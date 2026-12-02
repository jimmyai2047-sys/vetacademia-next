import "dotenv/config";
import mammoth from "mammoth";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Upload the B.V.Sc & A.H. "Livestock Production Management" (MSVE 2016 UG,
// complete book with covers) into the site — same pipeline as the AHDP /
// anatomy uploads.
//
//   Book  : 857 <h1> segments — 7 front matter (Preface…List of Figures),
//           849 numbered section h1s ("N.M Title"), 1 Master Reference List
//           (both edges skipped). Chapters are NOT h1s: each starts with
//           <p>Chapter N: Title</p> + a LEARNING OBJECTIVES table, then its
//           section h1s. The book's own Course Syllabus table maps every
//           chapter to syllabus Unit I–IX (authoritative unitNumber).
//   Rows  : one Chapter row per book chapter (83 total) replacing the 18 MSVE
//           placeholder rows. Titles "Chapter NN: <book title>" (zero-padded
//           so the title tiebreak sorts numerically), unitNumber = syllabus
//           unit 1..9 (several chapters share a unit → they group in the
//           same "Unit N" box), type THEORY except the five dedicated
//           "Practical Manual for Unit …" chapters (28/36/47/59/67) →
//           78 Theory + 5 Practical. Tags ["BVSC","BVSC-LPM-101",
//           "theory|practical","ch-NN"] — the ch-NN tag is on ALL chapters
//           (practicals too) because the reader matches a chapter's mock
//           test only via /^ch-(\d+)$/i.
//   MCQs  : every chapter's "N.x Multiple Choice Questions" section
//           (questions <p><strong>N.</strong> …</p> + 2×2 option table,
//           then <h3>Answer Key</h3> + "N. (x)" key table) becomes
//           (a) ChapterMcq rows → /reader/[id]/practice, and
//           (b) one MockTest + Question rows per chapter, titled
//               "BVSC-LPM-101 Ch-NN: <title> - Mock Test (N MCQs)" →
//               the "Chapter Mock Test" card at the end of that chapter.
//           MCQ text also stays visible in the chapter content (AHDP rule).
//   Images: embedded figures re-encoded to WebP (q85, max 1600px) straight to
//           R2 (media.vetacademia.in/chapters/bvsc-lpm/) with immutable
//           cache headers — never through the Next.js server.
//
// Usage:
//   node scripts/upload-bvsc-lpm.mjs                 # DRY RUN (default)
//   node scripts/upload-bvsc-lpm.mjs --write         # insert into the DB
//   node scripts/upload-bvsc-lpm.mjs --write --force # replace + snapshot
//
// Safety: without --write nothing is written (no DB, no R2). Without --force a
// subject that already holds real chapters aborts instead of being replaced;
// every replaced chapter is snapshotted to ChapterRevision (reason "replace").
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = "cmsqtr43n004pwwk5mo5a4ltl"; // B.V.Sc & A.H. | Livestock Production Management
const SUBJECT_CODE = "BVSC-LPM-101";
const PROGRAMME_ID = "cmsqtq5k00001wwk5lrs3dpz5"; // B.V.Sc & A.H.
const AUTHOR = "Dr. Ashok Baindha";
const DOCX =
  "D:/Preparation for Competitive Examinations/Books/B.V.Sc & A.H/Livestock Production Management/LPM_Complete_Book_MSVE2016_UG_Final_With_Covers.docx";

const WRITE = process.argv.includes("--write");
const DRY_RUN = !WRITE;
const FORCE = process.argv.includes("--force");
const SAMPLE = process.argv.includes("--sample");

const EXPECTED_H1 = 857; // 7 front matter + 849 section h1s + Master Reference List
const EXPECTED_CHAPTERS = 83;
const EXPECTED_SECTIONS = 849; // every numbered "N.M" h1 becomes one lecture
const THEORY_TOTAL = 78;
const PRACTICAL_TOTAL = 5;
const MCQ_CHAPTERS = 83; // every chapter ends with an MCQ section
const MCQS_PER_CHAPTER = 20; // book format: 20 questions + answer key each
const FRONT_MATTER_H1 = 7; // Preface … List of Figures
// The five dedicated practical-manual chapters (from the book's syllabus
// table: titles start "Practical Manual for Unit …"). Ch 16 also mentions a
// practical manual in its title but stays THEORY per the import decision.
const PRACTICAL_CHAPTERS = new Set([28, 36, 47, 59, 67]);
const IMG_PREFIX = "chapters/bvsc-lpm/";
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";

// ── Image pipeline ─────────────────────────────────────────────────────────
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const H2_RE = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
const MCQ_HEAD_RE = /<h1[^>]*>([\s\S]*?Multiple Choice Questions[\s\S]*?)<\/h1>/i;
const CHAPTER_HEAD_RE =
  /<p[^>]*>(?:<[^>]+>)*Chapter\s+(\d{1,2})\s*:\s*([^<]{0,200})/gi;
const ARTIFACTS = ["HYPERLINK", "mso-", "MERGEFORMAT", "PAGEREF"];

const pad2 = (n) => String(n).padStart(2, "0");

// ── Sanitizer (same allow-list as src/lib/content.ts) ──────────────────────
function sanitize(html) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "strong", "b", "em", "i", "u", "s", "h1", "h2", "h3", "h4",
      "ul", "ol", "li", "a", "img", "blockquote", "code", "pre", "span",
      "sup", "sub", "table", "thead", "tbody", "tfoot", "tr", "td", "th", "caption",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "loading", "decoding"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
      "*": ["class", "style"],
    },
    transformTags: {
      img: (tagName, attribs) => {
        if (attribs.src && /^data:image\/svg/i.test(attribs.src.trim())) delete attribs.src;
        return { tagName, attribs: { ...attribs, loading: "lazy", decoding: "async" } };
      },
    },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|center|right|justify)$/],
        "font-weight": [/^(normal|bold|bolder|lighter|\d+)$/],
        "font-style": [/^(normal|italic|oblique)$/],
        "font-size": [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|small|medium|large|x-small|x-large|smaller|larger)$/],
        "text-decoration": [/^(none|underline|line-through|overline)$/],
        "vertical-align": [/^(top|middle|bottom|baseline|sub|super)$/],
        width: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto)$/],
        height: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto)$/],
        border: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto|collapse|none)$/],
        padding: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto)$/],
        margin: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto)$/],
        "list-style-type": [/^(disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman|none)$/],
      },
    },
    allowedSchemes: ["http", "https"],
    allowedSchemesByTag: { img: ["http", "https", "data"] },
  });
}

function plain(html) {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}

function countTag(html, tag) {
  return (html.match(new RegExp(`<${tag}[\\s>]`, "gi")) || []).length;
}

// Section content starts below its own section <h1>, so re-level the headings
// (same rule as the anatomy book: content headings live one level down).
function fixHeadings(html) {
  return html
    .replace(/<\/?h[56]\b/gi, (m) => m.replace(/h[56]/, "h4"))
    .replace(/<\/?h1\b/gi, (m) => m.replace("h1", "h2"))
    .replace(/<\/?h3\b/gi, (m) => m.replace("h3", "h2"))
    .replace(/<\/?h4\b/gi, (m) => m.replace("h4", "h3"));
}

// Split a chapter body on its "N.M …" section <h1>s. Everything before the
// first h1 (the <p>Chapter N: Title</p> heading + LEARNING OBJECTIVES table)
// rides along on the first section's content.
function splitSections(body) {
  const matches = [...body.matchAll(H1_RE)];
  if (!matches.length) return [];
  const sections = [];
  const pre = body.slice(0, matches[0].index);
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : body.length;
    const title = plain(matches[i][1]).replace(/\s+/g, " ").trim().slice(0, 200);
    let content = body.slice(start, end);
    if (i === 0 && pre) content = pre + content;
    sections.push({ title, content });
  }
  return sections;
}

// ── R2 (media.vetacademia.in) ──────────────────────────────────────────────
let s3 = null;
function r2() {
  if (!s3) {
    const accountId = process.env.R2_ACCOUNT_ID;
    if (!accountId || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) {
      throw new Error("R2_* env vars are missing — cannot upload images.");
    }
    s3 = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
      forcePathStyle: true,
    });
  }
  return s3;
}

const EXT_MIME = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", gif: "image/gif", svg: "image/svg+xml" };

const imgCache = new Map(); // sha1 -> public url

async function uploadImages(html, { upload }) {
  if (!html || !/data:image\//.test(html)) return { html, uploaded: 0, pending: 0 };
  const matches = [...html.matchAll(INLINE_IMG_RE)];
  const unique = new Map();
  for (const m of matches) if (!unique.has(m[1])) unique.set(m[1], { dataUrl: m[1], mime: m[2], b64: m[3] });
  if (!upload) return { html, uploaded: 0, pending: unique.size };

  let uploaded = 0;
  let pending = 0;
  for (const u of unique.values()) {
    pending++;
    try {
      let buffer = Buffer.from(u.b64, "base64");
      let ext = (u.mime.split("/")[1] || "png").replace("+xml", "");
      if (ext === "jpeg") ext = "jpg";
      // Content-addressed key: identical figures are uploaded once, and the
      // immutable cache header stays truthful forever.
      const sha = createHash("sha1").update(buffer).digest("hex").slice(0, 20);
      if (imgCache.has(sha)) {
        // Same bytes already uploaded under a (possibly different) data URL —
        // still map THIS data URL so the swap below rewrites it too.
        imgCache.set(u.dataUrl, imgCache.get(sha));
        continue;
      }

      if (ext !== "svg") {
        try {
          const sharp = (await import("sharp")).default;
          const meta = await sharp(buffer).metadata();
          const needsResize = meta.width && meta.width > IMG_MAX_WIDTH;
          buffer = await sharp(buffer)
            .rotate()
            .resize(needsResize ? { width: IMG_MAX_WIDTH, withoutEnlargement: true } : undefined)
            .webp({ quality: IMG_QUALITY })
            .toBuffer();
          ext = "webp";
        } catch (e) {
          console.error("   sharp failed, keeping original bytes:", e.message);
        }
      }
      const key = `${IMG_PREFIX}${sha}.${ext}`;
      await r2().send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET,
          Key: key,
          Body: buffer,
          ContentType: EXT_MIME[ext] || "application/octet-stream",
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
      const url = `${R2_MEDIA_BASE}/${key}`;
      imgCache.set(sha, url);
      uploaded++;
      // mark this data url as resolved so it gets swapped below
      imgCache.set(u.dataUrl, url);
    } catch (e) {
      console.error("   image upload failed:", e.message);
      pending--;
    }
  }
  let out = html;
  for (const [dataUrl, url] of imgCache) {
    if (dataUrl.startsWith("data:image") && out.includes(dataUrl)) out = out.split(dataUrl).join(url);
  }
  return { html: out, uploaded, pending };
}

// ── End-of-chapter MCQ parsing (all 83 chapters) ───────────────────────────
// Book format (per chapter, its own <h1> "N.x Multiple Choice Questions"):
//   <p><strong>1.</strong> Question text?</p>
//   <table><tr><td><p>(a) Opt</p></td><td><p>(b) Opt</p></td></tr>
//         <tr><td><p>(c) Opt</p></td><td><p>(d) Opt</p></td></tr></table>   (2×2)
//   …
//   <h3>Answer Key</h3>
//   <table>… <p><strong>1. (b)</strong></p> …</table>                      (key)
function parseChapterMcqs(body) {
  const head = body.match(MCQ_HEAD_RE);
  if (!head) return null;
  const start = head.index + head[0].length;
  const rest = body.slice(start);
  const h1End = rest.search(/<h1/i);
  const region = h1End === -1 ? rest : rest.slice(0, h1End);

  // Split questions | answer key at the heading/paragraph that STARTS with
  // "Answer Key" (the instruction line, if any, may merely mention it).
  let keyPos = -1;
  for (const m of region.matchAll(/<(h[1-4]|p)[^>]*>([\s\S]*?)<\/\1>/gi)) {
    if (/^\s*Answer\s*Key/i.test(plain(m[2]))) {
      keyPos = m.index;
      break;
    }
  }
  const qRegion = keyPos > -1 ? region.slice(0, keyPos) : region;
  const keyRegion = keyPos > -1 ? region.slice(keyPos) : "";

  // Walk <p> and <table> tokens in document order: a <p> starting with
  // "<strong>N.</strong>" opens a question, the next <table> holds its four
  // options as (a)…(d) cell texts.
  const tokens = [...qRegion.matchAll(/<table[^>]*>[\s\S]*?<\/table>|<p[^>]*>[\s\S]*?<\/p>/gi)];
  const questions = [];
  let cur = null;
  let awaitingOpts = false;
  for (const t of tokens) {
    const raw = t[0];
    if (/^<table/i.test(raw)) {
      if (cur && awaitingOpts) {
        const cells = [...raw.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
          decode(plain(c[1])).replace(/\s+/g, " ").trim()
        );
        cur.optCells = cells;
        awaitingOpts = false;
      }
      continue;
    }
    const para = decode(plain(raw));
    const qm = para.match(/^\s*(\d{1,3})\.\s+([\s\S]*)$/);
    if (qm) {
      if (cur) questions.push(cur);
      cur = { n: Number(qm[1]), text: qm[2].trim(), optCells: null };
      awaitingOpts = true;
      continue;
    }
    if (!cur) continue;
    if (awaitingOpts && /\(\s*[a-dA-D]\s*\)/.test(para)) {
      // Options sharing a paragraph instead of a table (defensive fallback).
      cur.optCells = [...para.matchAll(/\(\s*([a-dA-D])\s*\)\s*([^]*?)(?=\(\s*[a-dA-D]\s*\)|$)/gi)].map(
        (m) => `(${m[1]}) ${m[2]}`
      );
      awaitingOpts = false;
    } else if (awaitingOpts) {
      cur.text += " " + para; // wrapped question line
    }
  }
  if (cur) questions.push(cur);

  const key = new Map();
  for (const m of decode(plain(keyRegion)).matchAll(/(\d{1,3})\s*\.\s*\(([a-dA-D])\)/g)) {
    if (!key.has(Number(m[1]))) key.set(Number(m[1]), m[2].toLowerCase());
  }

  const out = [];
  const errors = [];
  const seen = new Set();
  for (const q of questions) {
    if (seen.has(q.n)) {
      errors.push(`Q${q.n}: duplicate question number`);
      continue;
    }
    seen.add(q.n);
    const cells = (q.optCells || []).filter((c) => /^\(\s*[a-dA-D]\s*\)/.test(c));
    const labels = cells.map((c) => c.match(/^\(\s*([a-dA-D])\s*\)/)[1].toLowerCase());
    if (cells.length !== 4 || labels.join("") !== "abcd") {
      errors.push(
        `Q${q.n}: ${cells.length} option cell(s) [${labels.join(",")}] in "${q.text.slice(0, 70)}"`
      );
      continue;
    }
    const opts = cells.map((c) => c.replace(/^\(\s*[a-dA-D]\s*\)\s*/, "").replace(/\s+/g, " ").trim());
    if (opts.some((o) => !o)) {
      errors.push(`Q${q.n}: empty option`);
      continue;
    }
    const letter = key.get(q.n);
    if (!letter) {
      errors.push(`Q${q.n}: no answer in key`);
      continue;
    }
    const correctIndex = "abcd".indexOf(letter);
    out.push({
      n: q.n,
      question: q.text.replace(/\s+/g, " ").trim(),
      options: opts,
      correctIndex,
      explanation: `Correct answer — (${letter}) ${opts[correctIndex]}`,
    });
  }
  if (key.size && out.length !== key.size) {
    errors.push(`parsed ${out.length} question(s) but key has ${key.size} entr(ies)`);
  }
  return { mcqs: out, keySize: key.size, errors };
}

function decode(s) {
  // Named entities are kept out of literal text here: the writer used for this
  // file decodes HTML entities, so the table is built from character codes.
  const NAMED = Object.fromEntries([
    ["lt", 60], ["gt", 62], ["amp", 38], ["quot", 34], ["apos", 39], ["nbsp", 160],
    ["hellip", 8230], ["mdash", 8212], ["ndash", 8211], ["lsquo", 8216], ["rsquo", 8217],
    ["ldquo", 8220], ["rdquo", 8221], ["bull", 8226], ["middot", 183], ["copy", 169],
    ["reg", 174], ["trade", 8482], ["infin", 8734], ["deg", 176], ["times", 215],
    ["divide", 247], ["minus", 8722], ["rupee", 8377], ["sect", 167], ["para", 182],
    ["dagger", 8224], ["prime", 8242], ["micro", 181], ["laquo", 171], ["raquo", 187],
    ["alpha", 945], ["beta", 946], ["gamma", 947], ["delta", 948], ["pi", 960],
    ["sigma", 963], ["omega", 969], ["sup1", 185], ["frac12", 189], ["euro", 8364],
  ]);
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-zA-Z]+);/g, (m, name) => {
      const code = NAMED[name] ?? NAMED[name.toLowerCase()];
      return code === undefined ? m : String.fromCodePoint(code);
    })
    .replace(/\u00a0/g, " ");
}

// Course Syllabus table → chapter number → syllabus unit (1..9).
// Rows look like: "12 || Livestock Sector of India… || I" (roman I–IX).
function parseUnitMap(html, h1s) {
  const i = h1s.findIndex((m) => plain(m[1]) === "Course Syllabus");
  if (i === -1) throw new Error("Course Syllabus h1 not found");
  const seg = html.slice(h1s[i].index + h1s[i][0].length, h1s[i + 1].index);
  const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };
  const map = new Map();
  for (const row of seg.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      plain(c[1]).replace(/\s+/g, " ").trim()
    );
    if (cells.length < 3) continue;
    if (!/^\d{1,2}$/.test(cells[0])) continue;
    const unit = ROMAN[cells[2].toUpperCase()];
    if (!unit) continue;
    map.set(Number(cells[0]), { unit, syllabusTitle: cells[1] });
  }
  if (map.size !== EXPECTED_CHAPTERS) {
    throw new Error(`Course Syllabus maps ${map.size} chapters, expected ${EXPECTED_CHAPTERS}`);
  }
  return map;
}

// ── Build rows (no writes) ─────────────────────────────────────────────────
async function buildRows({ upload }) {
  console.log(`\n=== ${SUBJECT_CODE} | Livestock Production Management (B.V.Sc & A.H.) ===`);
  console.log("source:", DOCX);
  const buffer = readFileSync(DOCX);
  console.log(`read ${(buffer.length / 1024 / 1024).toFixed(1)} MB, converting with mammoth...`);
  const t0 = Date.now();
  const { value: html } = await mammoth.convertToHtml({ buffer }, { convertImage: mammoth.images.dataUri });
  console.log(
    `converted in ${((Date.now() - t0) / 1000).toFixed(1)}s | html=${(html.length / 1024 / 1024).toFixed(1)} MB | ` +
      `imgs=${(html.match(/<img/gi) || []).length} | tables=${(html.match(/<table/gi) || []).length}`
  );

  const h1s = [...html.matchAll(H1_RE)];
  if (h1s.length !== EXPECTED_H1) {
    throw new Error(`expected ${EXPECTED_H1} <h1> headings, found ${h1s.length} — wrong source file?`);
  }

  const unitByChapter = parseUnitMap(html, h1s);

  // Chapter headings live in <p> paragraphs ("Chapter N: Title"), NOT in h1s.
  // Search only AFTER the Contents segment so its TOC entries (same wording,
  // <a href> anchors) never match — that region yields exactly the 83 body
  // headings with <a id> anchors.
  const contentsIdx = h1s.findIndex((m) => plain(m[1]) === "Contents");
  if (contentsIdx === -1) throw new Error("Contents h1 not found");
  const searchFrom = h1s[contentsIdx + 1].index;
  const masterIdx = h1s.findIndex((m) => /^Master Reference List/.test(plain(m[1])));
  if (masterIdx === -1) throw new Error("Master Reference List h1 not found");
  const masterAt = h1s[masterIdx].index;

  const heads = [];
  for (const m of html.slice(searchFrom).matchAll(CHAPTER_HEAD_RE)) {
    heads.push({
      n: Number(m[1]),
      bookTitle: m[2].replace(/\s+/g, " ").trim(),
      at: searchFrom + m.index,
    });
  }
  if (heads.length !== EXPECTED_CHAPTERS) {
    throw new Error(`found ${heads.length} chapter headings, expected ${EXPECTED_CHAPTERS}`);
  }
  const seenN = new Set();
  for (let k = 0; k < heads.length; k++) {
    if (heads[k].n !== k + 1) {
      throw new Error(`chapter headings out of order at #${k + 1}: got ${heads[k].n}`);
    }
    if (seenN.has(heads[k].n)) throw new Error(`duplicate chapter heading ${heads[k].n}`);
    seenN.add(heads[k].n);
  }

  const rows = [];
  const mcqTotals = { chapters: 0, questions: 0, parseErrors: [] };
  let totalUploaded = 0;
  let totalPending = 0;
  let totalSections = 0;
  let totalHtml = 0;

  for (let k = 0; k < heads.length; k++) {
    const { n, bookTitle } = heads[k];
    const start = heads[k].at;
    const end = k + 1 < heads.length ? heads[k + 1].at : masterAt;
    const body = html.slice(start, end);
    const unitInfo = unitByChapter.get(n);
    if (!unitInfo) throw new Error(`ch ${n}: no syllabus unit mapping`);
    const unit = unitInfo.unit;
    const type = PRACTICAL_CHAPTERS.has(n) ? "PRACTICAL" : "THEORY";
    if (type === "PRACTICAL" && !/^Practical Manual for Unit/i.test(bookTitle)) {
      throw new Error(`ch ${n}: planned practical but title is "${bookTitle.slice(0, 60)}"`);
    }
    const title = `Chapter ${pad2(n)}: ${bookTitle}`.slice(0, 200);

    const sections = splitSections(body);
    const processed = [];
    let imgs = 0;
    let pending = 0;

    if (sections.length === 0) {
      const r = await uploadImages(fixHeadings(body), { upload });
      imgs = r.uploaded; pending = r.pending;
      processed.push({ title: "Content", content: r.html, contentOnly: true });
    } else {
      for (const s of sections) {
        const fixed = fixHeadings(s.content);
        const r = await uploadImages(fixed, { upload });
        imgs += r.uploaded; pending += r.pending;
        processed.push({ title: s.title, content: r.html });
      }
    }

    const sanitized = processed.map((p) => ({ ...p, content: sanitize(p.content) }));
    const bad = sanitized.filter((p) => /<h[5-6][\s>]/i.test(p.content));
    if (bad.length) throw new Error(`${title}: <h5>/<h6> survived sanitizing in ${bad.length} section(s)`);
    const art = ARTIFACTS.filter((a) => sanitized.some((p) => p.content.includes(a)));
    if (art.length) console.log(`  WARN ${title}: artifacts left: ${art.join(", ")}`);

    // MCQs + answer key from the book's own end-of-chapter section.
    let mcqs = [];
    const parsed = parseChapterMcqs(body);
    if (!parsed) {
      mcqTotals.parseErrors.push(`Ch ${pad2(n)}: no MCQ section`);
    } else {
      mcqs = parsed.mcqs;
      for (const e of parsed.errors) mcqTotals.parseErrors.push(`Ch ${pad2(n)} ${e}`);
      if (mcqs.length !== MCQS_PER_CHAPTER) {
        mcqTotals.parseErrors.push(`Ch ${pad2(n)}: only ${mcqs.length} MCQs (key had ${parsed.keySize})`);
      }
      mcqTotals.chapters++;
      mcqTotals.questions += mcqs.length;
      if (SAMPLE && [1, 28, 83].includes(n)) {
        for (const m of mcqs.slice(0, 2)) {
          console.log(
            `      Q${m.n}: ${m.question.slice(0, 110)}\n` +
              `        ${m.options.map((o, i) => (i === m.correctIndex ? `[${o}]` : o)).join(" | ").slice(0, 240)}`
          );
        }
      }
    }

    const sectionsOut = sanitized.filter((p) => !p.contentOnly);
    const content = sanitized.length === 1 && sanitized[0].contentOnly ? sanitized[0].content : "";
    const totalLen = sanitized.reduce((s, p) => s + p.content.length, 0);
    totalHtml += totalLen;
    totalUploaded += imgs;
    totalPending += pending;
    totalSections += sectionsOut.length;

    rows.push({
      no: n,
      title,
      bookTitle,
      unitNumber: unit,
      type,
      tags: ["BVSC", SUBJECT_CODE, type === "THEORY" ? "theory" : "practical", `ch-${pad2(n)}`],
      description: plain(sanitized[0].content).slice(0, 300),
      author: AUTHOR,
      content,
      sections: sectionsOut.map((p, k2) => ({ title: p.title, content: p.content, order: k2 })),
      mcqs,
      imgs,
      pending,
      tables: sanitized.reduce((s, p) => s + countTag(p.content, "table"), 0),
    });

    console.log(
      `  u${String(unit).padStart(2)} [${type === "THEORY" ? "TH" : "PR"}] ` +
        `${title.slice(0, 56).padEnd(56)} sec=${String(sectionsOut.length).padStart(2)} ` +
        `html=${String(totalLen).padStart(7)} tbl=${String(rows[rows.length - 1].tables).padStart(3)} ` +
        `img=${upload ? imgs : pending} mcq=${mcqs.length}`
    );
  }

  console.log(
    `\ntotals: ${rows.length} chapters (${rows.filter((r) => r.type === "THEORY").length} theory + ` +
      `${rows.filter((r) => r.type === "PRACTICAL").length} practical), ${totalSections} sections, ` +
      `html=${totalHtml} chars, images uploaded=${totalUploaded} pending=${totalPending}, ` +
      `MCQs=${mcqTotals.questions} across ${mcqTotals.chapters} chapters`
  );
  if (mcqTotals.parseErrors.length) {
    console.log(`\nMCQ parse problems (${mcqTotals.parseErrors.length}):`);
    for (const e of mcqTotals.parseErrors.slice(0, 60)) console.log("  - " + e);
  }

  // ── Plan validation ───────────────────────────────────────────────────────
  const th = rows.filter((r) => r.type === "THEORY").length;
  const pr = rows.filter((r) => r.type === "PRACTICAL").length;
  if (rows.length !== EXPECTED_CHAPTERS) {
    throw new Error(`plan mismatch: ${rows.length} chapters (want ${EXPECTED_CHAPTERS})`);
  }
  if (th !== THEORY_TOTAL || pr !== PRACTICAL_TOTAL) {
    throw new Error(`plan mismatch: ${th} theory (want ${THEORY_TOTAL}) / ${pr} practical (want ${PRACTICAL_TOTAL})`);
  }
  // Units repeat within a type on purpose (grouping), but must all be 1..9
  // and every unit must be covered by theory chapters.
  const thUnits = new Set(rows.filter((r) => r.type === "THEORY").map((r) => r.unitNumber));
  if (thUnits.size !== 9 || [...thUnits].some((u) => u < 1 || u > 9)) {
    throw new Error(`theory chapters cover ${thUnits.size} units (${[...thUnits].sort().join(",")}), expected 1..9`);
  }
  if (mcqTotals.chapters !== MCQ_CHAPTERS) {
    throw new Error(`expected MCQ sections in ${MCQ_CHAPTERS} chapters, found ${mcqTotals.chapters}`);
  }
  if (mcqTotals.questions !== MCQ_CHAPTERS * MCQS_PER_CHAPTER) {
    throw new Error(
      `parsed ${mcqTotals.questions} MCQs, expected ${MCQ_CHAPTERS * MCQS_PER_CHAPTER} — answer-key format mismatch?`
    );
  }
  if (mcqTotals.parseErrors.some((e) => /only \d+ MCQs|no MCQ section/.test(e))) {
    throw new Error("some chapters parsed the wrong number of MCQs — see problems list above");
  }
  if (totalSections !== EXPECTED_SECTIONS) {
    throw new Error(`split ${totalSections} sections, expected ${EXPECTED_SECTIONS}`);
  }

  return rows;
}

// ── DB write ───────────────────────────────────────────────────────────────
async function writeSubject(prisma, rows) {
  const existing = await prisma.chapter.findMany({
    where: { subjectId: SUBJECT_ID },
    include: { _count: { select: { sections: true, mcqs: true } } },
  });
  const real = existing.filter((c) => c._count.sections > 0 || c._count.mcqs > 0 || c.content.length > 2000);
  if (real.length && !FORCE) {
    throw new Error(
      `${SUBJECT_CODE}: ${existing.length} existing chapter(s) include ${real.length} with real content ` +
        `(e.g. "${real[0].title}"). Re-run with --write --force to replace them (snapshotted to ChapterRevision first).`
    );
  }

  const oldTests = await prisma.mockTest.findMany({
    where: { subjectId: SUBJECT_ID, title: { startsWith: SUBJECT_CODE } },
    select: { id: true },
  });

  const created = await prisma.$transaction(
    async (tx) => {
      if (existing.length) {
        await tx.chapterRevision.createMany({
          data: existing.map((c) => ({
            chapterId: c.id,
            subjectId: SUBJECT_ID,
            title: c.title,
            content: c.content,
            unitNumber: c.unitNumber,
            reason: "replace",
            meta: { script: "upload-bvsc-lpm.mjs", source: DOCX, replacedAt: new Date().toISOString() },
          })),
        });
      }
      if (oldTests.length) await tx.mockTest.deleteMany({ where: { id: { in: oldTests.map((t) => t.id) } } });

      const ids = [];
      const mcqRows = [];
      const mockRows = [];

      for (const r of rows) {
        const ch = await tx.chapter.create({
          data: {
            subjectId: SUBJECT_ID,
            title: r.title,
            content: r.content,
            unitNumber: r.unitNumber,
            type: r.type,
            status: "PUBLISHED",
            isDemo: false,
            description: r.description,
            tags: r.tags,
            author: r.author,
            sections: {
              create: r.sections.map((s) => ({ title: s.title, content: s.content, order: s.order })),
            },
          },
        });
        ids.push(ch.id);

        if (r.mcqs.length) {
          r.mcqs.forEach((m, k) => {
            mcqRows.push({
              chapterId: ch.id,
              question: m.question,
              options: JSON.stringify(m.options),
              correctIndex: m.correctIndex,
              marks: 1,
              explanation: m.explanation,
              difficulty: 2,
              order: k,
            });
          });
          // Title must start with the subject code (reader mockPrefix query)
          // and carry "Ch-NN" matching this chapter's ch-NN tag; the book
          // title goes in WITHOUT its "Chapter NN:" prefix (already there as
          // "Ch-NN:").
          mockRows.push({
            chapterTitle: r.title,
            title: `${SUBJECT_CODE} Ch-${pad2(r.no)}: ${r.bookTitle} - Mock Test (${r.mcqs.length} MCQs)`,
            total: r.mcqs.length,
            questions: r.mcqs,
          });
        }
      }

      if (mcqRows.length) await tx.chapterMcq.createMany({ data: mcqRows });

      const mockIds = [];
      for (const m of mockRows) {
        const createdTest = await tx.mockTest.create({
          data: {
            title: m.title,
            description: `${m.chapterTitle} — End-of-chapter multiple choice questions from the Livestock Production Management book (with answer key).`,
            duration: Math.max(m.total, 10),
            totalMarks: m.total,
            subjectId: SUBJECT_ID,
            exam: null,
            kind: "MOCK",
            isDemo: false,
            questions: {
              create: m.questions.map((q) => ({
                text: q.question,
                options: JSON.stringify(q.options),
                correctAnswer: q.correctIndex,
                marks: 1,
                explanation: q.explanation,
                difficulty: 2,
              })),
            },
          },
        });
        mockIds.push(createdTest.id);
      }

      if (existing.length) {
        await tx.chapter.deleteMany({ where: { id: { in: existing.map((c) => c.id) } } });
        console.log(`  deleted ${existing.length} old chapter(s) (snapshot in ChapterRevision)`);
      }

      return {
        ids,
        sections: rows.reduce((s, r) => s + r.sections.length, 0),
        mcqs: mcqRows.length,
        mocks: mockIds.length,
      };
    },
    { timeout: 600000, maxWait: 60000 }
  );
  return created;
}

async function verify(prisma, want) {
  const chapters = await prisma.chapter.findMany({
    where: { subjectId: SUBJECT_ID },
    orderBy: [{ unitNumber: "asc" }, { title: "asc" }],
    select: {
      id: true, title: true, unitNumber: true, type: true, tags: true,
      _count: { select: { sections: true, mcqs: true } },
    },
  });
  const mocks = await prisma.mockTest.findMany({
    where: { subjectId: SUBJECT_ID },
    select: { id: true, title: true, _count: { select: { questions: true } } },
  });
  console.log(
    `\nVERIFY: ${chapters.length} chapters, ` +
      `${chapters.reduce((s, c) => s + c._count.sections, 0)} sections, ` +
      `${chapters.reduce((s, c) => s + c._count.mcqs, 0)} ChapterMcqs, ${mocks.length} mock tests`
  );
  for (const c of chapters.slice(0, 15)) {
    const chTag = (c.tags ?? []).find((t) => /^ch-\d+$/.test(t)) ?? "";
    console.log(
      `  u${String(c.unitNumber).padStart(2)} ${c.type === "PRACTICAL" ? "PR" : "TH"} ${chTag.padEnd(6)} ` +
        `${c.title.slice(0, 54).padEnd(54)} sec=${String(c._count.sections).padStart(2)} mcq=${String(c._count.mcqs).padStart(3)} ${c.id}`
    );
  }
  if (chapters.length > 15) console.log(`  ... ${chapters.length - 15} more`);

  const theory = chapters.filter((c) => c.type !== "PRACTICAL");
  const practical = chapters.filter((c) => c.type === "PRACTICAL");
  const broken = chapters.filter((c) => c._count.sections === 0 && c._count.mcqs === 0);
  const noMock = chapters.filter((c) => {
    const tag = (c.tags ?? []).map((t) => t.match(/^ch-(\d+)$/)).find(Boolean);
    if (!tag) return true;
    const wantTag = `Ch-${pad2(Number(tag[1]))}:`;
    return !mocks.some((m) => m.title.includes(wantTag));
  });
  const gotSections = chapters.reduce((s, c) => s + c._count.sections, 0);
  const gotMcqs = chapters.reduce((s, c) => s + c._count.mcqs, 0);
  const gotMockQs = mocks.reduce((s, m) => s + m._count.questions, 0);
  console.log(
    `  chapters=${chapters.length}/${want.chapters} sections=${gotSections}/${want.sections} ` +
      `mcqs=${gotMcqs}/${want.mcqs} mocks=${mocks.length}/${want.mocks} mockQuestions=${gotMockQs}/${want.mcqs}\n` +
      `  theory=${theory.length}/${want.theory}, practical=${practical.length}/${want.practical}`
  );
  if (broken.length) console.log(`  WARN ${broken.length} chapter(s) with no sections and no MCQs`);
  if (noMock.length) console.log(`  WARN ${noMock.length} chapter(s) without a matching mock test: ${noMock.map((c) => c.title.slice(0, 30)).join(" | ")}`);
  const mismatch =
    chapters.length !== want.chapters ||
    gotSections !== want.sections ||
    gotMcqs !== want.mcqs ||
    mocks.length !== want.mocks ||
    gotMockQs !== want.mcqs ||
    theory.length !== want.theory ||
    practical.length !== want.practical ||
    broken.length > 0 ||
    noMock.length > 0;
  if (mismatch) throw new Error("VERIFY FAILED — counts differ from the plan above");
  return chapters;
}

async function main() {
  console.log(`mode: ${DRY_RUN ? "DRY RUN (no DB / no R2 writes)" : WRITE && FORCE ? "LIVE INSERT + FORCE" : "LIVE INSERT"}`);

  const rows = await buildRows({ upload: !DRY_RUN });

  if (DRY_RUN) {
    console.log("\nDRY RUN — nothing written. Re-run with --write to insert.");
    return;
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    const subj = await prisma.subject.findUnique({
      where: { id: SUBJECT_ID },
      select: { code: true, name: true, programmeId: true },
    });
    if (!subj) throw new Error(`subject ${SUBJECT_ID} not found`);
    if (subj.programmeId !== PROGRAMME_ID) throw new Error("subject belongs to another programme");
    if (subj.code !== SUBJECT_CODE) console.log(`  note: DB code is "${subj.code}", config says "${SUBJECT_CODE}"`);

    const created = await writeSubject(prisma, rows);
    console.log(
      `  inserted ${created.ids.length} chapters + ${created.sections} sections + ` +
        `${created.mcqs} ChapterMcqs + ${created.mocks} mock tests`
    );
    await verify(prisma, {
      chapters: rows.length,
      sections: rows.reduce((s, r) => s + r.sections.length, 0),
      mcqs: rows.reduce((s, r) => s + r.mcqs.length, 0),
      mocks: rows.filter((r) => r.mcqs.length > 0).length,
      theory: rows.filter((r) => r.type === "THEORY").length,
      practical: rows.filter((r) => r.type === "PRACTICAL").length,
    });
  } finally {
    await prisma.$disconnect();
  }
  console.log("\nDone.");
}

main().catch((e) => {
  console.error("\nFAILED:", e.message || e);
  process.exit(1);
});
