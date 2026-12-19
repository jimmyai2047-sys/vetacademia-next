import "dotenv/config";
import mammoth from "mammoth";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Upload the B.V.Sc & A.H. IV Professional Year "Veterinary Surgery and
// Radiology" textbook (MSVE-2016, Final Book 2026-12-19 v3.3) into the site —
// the same pipeline as the upload-bvsc-vmi / -anatomy / -lpm / -vph books.
//
//   Book  : 47 <h1> segments — all 47 are chapters; the front matter
//           (Copyright, Preface, Contents, 1.58 MB) sits BEFORE h1 #0 and is
//           skipped. Units follow the book's own preface AND its
//           inter-chapter unit-divider pages (both agree):
//             I   ch 1–9   Veterinary General Surgery      (Paper I)
//             II  ch 10–18 Veterinary Anaesthesiology      (Paper I)
//             III ch 19–24 Veterinary Diagnostic Imaging   (Paper I)
//             IV  ch 25–30 Regional Surgery I: Head & Neck (Paper I)
//             V   ch 31–38 Regional Surgery II             (Paper II)
//             VI  ch 39–47 Orthopaedics and Lameness       (Paper II)
//   Rows  : 47 Chapter rows, ALL THEORY, split on <h2> into ChapterSection
//           "lectures" (542 sections = 495 <h2> + 47 "Introduction"
//           pre-sections). Titles are zero-padded "Chapter NN: <title>";
//           tags ["BVSC","BVSC-VSR-401","theory","ch-NN"].
//           Every chapter body is truncated at the end of its Answer-Key
//           table: what follows is layout/back matter — five UNIT divider
//           pages (after ch 9/18/24/30/38) and, after the last chapter, the
//           1.3 MB "About this book" back-cover flyer. None of it belongs in
//           a chapter (verified: 0 headings beyond the key tables).
//   MCQs  : every chapter ends with <h2>Multiple Choice Questions</h2> —
//           20 stems as <p><strong>N. …</strong></p> + four (a)–(d) option
//           paragraphs (separate or combined in one paragraph), then
//           <p><strong>Answer Key</strong></p> and a Q|Ans answer table with
//           "(d)"-style letters. Those 47 × 20 = 940 MCQs become
//             (a) ChapterMcq rows → /reader/[id]/practice, and
//             (b) one MockTest + 20 Question rows per chapter, titled
//                 "BVSC-VSR-401 Ch-NN: <topic> - Mock Test (20 MCQs)" →
//                 the "Chapter Mock Test" card at the end of that chapter
//                 (reader matches it through the ch-NN tag / "Ch-NN" title).
//           MCQ text also stays visible in the chapter content (AHDP rule).
//   Images: embedded figures re-encoded to WebP (q85, max 1600px) straight to
//           R2 (media.vetacademia.in/chapters/bvsc-vsr/) with immutable
//           cache headers — never through the Next.js server.
//   Replaces: the 12 empty MSVE syllabus stubs (6 THEORY + 6 PRACTICAL, all
//             < 50 chars, no sections/MCQs, no FK references) — snapshotted
//             to ChapterRevision first. MVSC-VSR / PHD-VSR are NOT touched.
//
// Usage:
//   node scripts/upload-bvsc-vsr.mjs                 # DRY RUN (default)
//   node scripts/upload-bvsc-vsr.mjs --write         # insert into the DB
//   node scripts/upload-bvsc-vsr.mjs --write --force # replace + snapshot
//
// Safety: without --write nothing is written (no DB, no R2). Without --force a
// subject that already holds real chapters aborts instead of being replaced;
// every replaced chapter is snapshotted to ChapterRevision (reason "replace").
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = "cmsqts1c00095wwk5yjuiwz8c"; // B.V.Sc & A.H. | Veterinary Surgery and Radiology
const SUBJECT_CODE = "BVSC-VSR-401";
const PROGRAMME_ID = "cmsqtq5k00001wwk5lrs3dpz5"; // B.V.Sc & A.H.
const AUTHOR = "Dr. Ashok Baindha";
const DOCX =
  "D:/Preparation for Competitive Examinations/Academic Programmes/B.VSc & A.H/Veterinary Surgery and Radiology/Surgery_Radiology_Book/Final Book/VSR_Textbook_BVSc_Final_Book_2026-12-19_v3.3.docx";

const WRITE = process.argv.includes("--write");
const DRY_RUN = !WRITE;
const FORCE = process.argv.includes("--force");
const SAMPLE = process.argv.includes("--sample");

const EXPECTED_H1 = 47; // all 47 h1s are chapters; front matter precedes h1 #0
const EXPECTED_CHAPTERS = 47;
const THEORY_TOTAL = 47;
const PRACTICAL_TOTAL = 0;
const MCQ_CHAPTERS = 47;
const MCQS_PER_CHAPTER = 20;
const EXPECTED_MCQS = MCQ_CHAPTERS * MCQS_PER_CHAPTER; // 940
// Dry-run validated: 495 <h2> + 47 "Introduction" pre-sections.
const EXPECTED_SECTIONS = 542;

const IMG_PREFIX = "chapters/bvsc-vsr/";
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";

// ── Book plan: chapter number → syllabus unit ───────────────────────────────
// Preface: "Units I–IV (Chapters 1–30) cover Paper I, and Units V–VI
// (Chapters 31–47) cover Paper II" — confirmed by the unit-divider pages
// that follow ch 9 / 18 / 24 / 30 / 38.
const UNIT_OF_CHAPTER = (n) =>
  n <= 9 ? 1 : n <= 18 ? 2 : n <= 24 ? 3 : n <= 30 ? 4 : n <= 38 ? 5 : 6;

// ── Image pipeline ─────────────────────────────────────────────────────────
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const H2_RE = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
const P_RE = /<p[^>]*>([\s\S]*?)<\/p>/gi;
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
        border: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto|collapse|none|solid|dashed|dotted|double|groove|ridge|inset|outset)$/],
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

function decode(s) {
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

function countTag(html, tag) {
  return (html.match(new RegExp(`<${tag}[\\s>]`, "gi")) || []).length;
}

// Section content starts below its own <h2>, so re-level the headings.
function fixHeadings(html) {
  return html
    .replace(/<\/?h[56]\b/gi, (m) => m.replace(/h[56]/, "h4"))
    .replace(/<\/?h1\b/gi, (m) => m.replace("h1", "h2"))
    .replace(/<\/?h3\b/gi, (m) => m.replace("h3", "h2"))
    .replace(/<\/?h4\b/gi, (m) => m.replace("h4", "h3"));
}

function splitSections(body) {
  const matches = [...body.matchAll(H2_RE)];
  if (!matches.length) return [];
  const sections = [];
  const pre = body.slice(0, matches[0].index);
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : body.length;
    const title = plain(matches[i][1]).slice(0, 200);
    let content = body.slice(start, end);
    if (i === 0 && plain(pre).length > 100) sections.push({ title: "Introduction", content: pre });
    else if (i === 0 && pre) content = pre + content;
    sections.push({ title, content });
  }
  return sections;
}

// ── Chapter body → truncated at the end of its Answer-Key table ────────────
// What follows the key is layout/back matter: five inter-chapter UNIT divider
// pages (after ch 9/18/24/30/38) and, after the last chapter, the 1.3 MB
// "About this book" back-cover flyer. Verified: 0 headings beyond the keys.
function truncateAfterAnswerKey(body) {
  const h2s = [...body.matchAll(H2_RE)];
  const mcq = h2s.find((m) => /^multiple choice questions?$/i.test(decode(plain(m[1]))));
  if (!mcq) return { body, dropped: 0 };
  const after = body.slice(mcq.index + mcq[0].length);
  const tables = [...after.matchAll(/<table[^>]*>[\s\S]*?<\/table>/gi)];
  if (!tables.length) return { body, dropped: 0 };
  const key = tables[tables.length - 1][0];
  const keyEnd = after.lastIndexOf(key) + key.length;
  const cut = mcq.index + mcq[0].length + keyEnd;
  return { body: body.slice(0, cut), dropped: body.length - cut };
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

const imgCache = new Map(); // sha1 / dataUrl -> public url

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
      imgCache.set(u.dataUrl, url);
      uploaded++;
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

// ── End-of-chapter MCQ parsing ─────────────────────────────────────────────
// Book format (per chapter):
//   <h2>Multiple Choice Questions</h2>
//   <p><strong>1. stem</strong></p>
//   <p>(a) …</p> <p>(b) …</p> <p>(c) …</p> <p>(d) …</p>     — OR —
//   <p>(a) … (b) … (c) … (d) …</p>                          (one paragraph)
//   …
//   <p><strong>Answer Key</strong></p>
//   <table> Q|Ans|Q|Ans|… (10 columns, "(d)"-style letters) </table>
function splitOptions(text) {
  const re = /\(\s*([A-Da-d])\s*\)/g;
  const marks = [];
  let m;
  while ((m = re.exec(text))) marks.push({ label: m[1].toUpperCase(), at: m.index, end: re.lastIndex });
  const chosen = [];
  let from = 0;
  for (const want of ["A", "B", "C", "D"]) {
    const found = marks.slice(from).find((k) => k.label === want);
    if (!found) return { error: `no (${want}) marker in "${text.slice(0, 80)}"` };
    chosen.push(found);
    from = marks.indexOf(found) + 1;
  }
  const opts = chosen.map((k, i) => {
    const s = k.end;
    const e = i + 1 < chosen.length ? chosen[i + 1].at : text.length;
    return text.slice(s, e).replace(/\s+/g, " ").trim();
  });
  if (opts.some((o) => !o)) return { error: `empty option in "${text.slice(0, 80)}"` };
  return { opts };
}

function parseMcqSection(seg) {
  const head = [...seg.matchAll(H2_RE)].find((m) => /^multiple choice questions?$/i.test(decode(plain(m[1]))));
  if (!head) return { error: "no MCQ h2" };
  const after = seg.slice(head.index + head[0].length);

  // The answer-key table is the LAST table in the section.
  const tables = [...after.matchAll(/<table[^>]*>[\s\S]*?<\/table>/gi)];
  if (!tables.length) return { error: "no answer key table" };
  const keyTable = tables[tables.length - 1][0];
  const keyPos = after.lastIndexOf(keyTable);
  const body = after.slice(0, keyPos);

  // Answers: rows of (Q, Ans) pairs — up to 5 pairs per row.
  const answers = new Map();
  const rows = [...keyTable.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  for (const r of rows) {
    const cells = [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => decode(plain(c[1])));
    if (/^q$/i.test(cells[0] ?? "")) continue; // header row
    if (cells.length % 2 !== 0) return { error: `key row has ${cells.length} cells` };
    for (let i = 0; i < cells.length; i += 2) {
      const n = Number(cells[i].replace(/[^\d]/g, ""));
      const a = (cells[i + 1].match(/\(?([A-Da-d])\)?/) || [])[1];
      if (!n || !a) return { error: `bad key pair "${cells[i]}"->"${cells[i + 1]}"` };
      answers.set(n, a.toUpperCase());
    }
  }

  // Questions: <p><strong>N. stem</strong></p> then option paragraphs.
  const questions = [];
  const errors = [];
  let cur = null;
  let inOptions = false;
  const paras = [...body.matchAll(P_RE)];
  for (const p of paras) {
    const inner = p[1];
    const stem = inner.match(/^\s*<strong>\s*(\d{1,2})\.\s*([\s\S]*?)<\/strong>\s*$/);
    if (stem) {
      if (cur) questions.push(cur);
      cur = { n: Number(stem[1]), stemHtml: stem[2], optTexts: [] };
      inOptions = true;
      continue;
    }
    if (!cur || !inOptions) continue;
    const txt = decode(plain(inner));
    if (/^answer key$/i.test(txt)) { inOptions = false; continue; }
    if (/^\(\s*[A-Da-d]\s*\)/.test(txt)) cur.optTexts.push(txt);
    else if (cur.optTexts.length) {
      // continuation of the previous option paragraph (wrapped text)
      cur.optTexts[cur.optTexts.length - 1] += " " + txt;
    }
  }
  if (cur) questions.push(cur);

  const mcqs = [];
  for (const q of questions) {
    const joined = q.optTexts.join(" ");
    const split = splitOptions(joined);
    if (split.error) { errors.push(`Q${q.n}: ${split.error}`); continue; }
    const letter = answers.get(q.n);
    if (!letter) { errors.push(`Q${q.n}: no answer in key`); continue; }
    const stemText = decode(plain(q.stemHtml));
    if (!stemText) { errors.push(`Q${q.n}: empty stem`); continue; }
    const correctIndex = "ABCD".indexOf(letter);
    mcqs.push({
      n: q.n,
      question: stemText,
      options: split.opts,
      correctIndex,
      explanation: `Correct answer — (${letter}) ${split.opts[correctIndex]}`,
    });
  }
  if (mcqs.length !== answers.size) {
    errors.push(`parsed ${mcqs.length} mcqs but key has ${answers.size} answers`);
  }
  return { mcqs, answers: answers.size, errors };
}

// "Introduction to Veterinary Surgery" → "Chapter 01: Introduction to Veterinary
// Surgery" (the book's h1s carry no chapter number; strip defensively anyway).
function normalizeChapterTitle(raw, n) {
  const rest = raw.replace(/^Chapter\s+\d{1,2}\s*:\s*/i, "").trim();
  return `Chapter ${pad2(n)}: ${rest}`.slice(0, 200);
}

// ── Build rows (no writes) ─────────────────────────────────────────────────
async function buildRows({ upload }) {
  console.log(`\n=== ${SUBJECT_CODE} | Veterinary Surgery and Radiology (B.V.Sc & A.H. IV Year) ===`);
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
  const h1Title = (i) => decode(plain(h1s[i][1])).replace(/\s+/g, " ").trim();

  // Plan guards — catch a re-ordered/renamed source file before any parsing.
  if (h1Title(0) !== "Introduction to Veterinary Surgery") {
    throw new Error(`h1 #0 is "${h1Title(0).slice(0, 60)}", expected "Introduction to Veterinary Surgery"`);
  }
  if (h1Title(EXPECTED_H1 - 1) !== "Luxations, Spinal Surgery, Amputation and Rehabilitation") {
    throw new Error(
      `h1 #${EXPECTED_H1 - 1} is "${h1Title(EXPECTED_H1 - 1).slice(0, 60)}", ` +
        `expected "Luxations, Spinal Surgery, Amputation and Rehabilitation"`
    );
  }

  const rows = [];
  const mcqTotals = { chapters: 0, questions: 0, parseErrors: [] };
  let totalUploaded = 0;
  let totalPending = 0;
  let totalSections = 0;
  let totalHtml = 0;
  let totalDropped = 0;

  const pushRow = async (row) => {
    const sections = splitSections(row.body);
    const processed = [];
    let imgs = 0;
    let pending = 0;

    if (sections.length === 0) {
      const r = await uploadImages(fixHeadings(row.body), { upload });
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
    if (bad.length) throw new Error(`${row.title}: <h5>/<h6> survived sanitizing in ${bad.length} section(s)`);
    const art = ARTIFACTS.filter((a) => sanitized.some((p) => p.content.includes(a)));
    if (art.length) console.log(`  WARN ${row.title}: artifacts left: ${art.join(", ")}`);

    const sectionsOut = sanitized.filter((p) => !p.contentOnly);
    const content = sanitized.length === 1 && sanitized[0].contentOnly ? sanitized[0].content : "";
    const totalLen = sanitized.reduce((s, p) => s + p.content.length, 0);
    totalHtml += totalLen;
    totalUploaded += imgs;
    totalPending += pending;
    totalSections += sectionsOut.length;

    rows.push({
      ...row,
      body: undefined,
      description: plain(sanitized[0].content).slice(0, 300),
      content,
      sections: sectionsOut.map((p, k) => ({ title: p.title, content: p.content, order: k })),
      imgs,
      pending,
      tables: sanitized.reduce((s, p) => s + countTag(p.content, "table"), 0),
    });

    console.log(
      `  u${String(row.unitNumber).padStart(2)} [${row.type === "THEORY" ? "TH" : "PR"}] ` +
        `${row.tag.padEnd(6)} ${row.title.slice(0, 54).padEnd(54)} sec=${String(sectionsOut.length).padStart(2)} ` +
        `html=${String(totalLen).padStart(7)} tbl=${String(rows[rows.length - 1].tables).padStart(3)} ` +
        `img=${upload ? imgs : pending} mcq=${row.mcqs.length}`
    );
  };

  // ── 47 theory chapters (h1 0–46) ─────────────────────────────────────────
  for (let i = 0; i < EXPECTED_H1; i++) {
    const n = i + 1;
    const rawTitle = h1Title(i);
    const seg = html.slice(
      h1s[i].index + h1s[i][0].length,
      i + 1 < h1s.length ? h1s[i + 1].index : html.length
    );
    const trunc = truncateAfterAnswerKey(seg);
    if (trunc.dropped) {
      totalDropped += trunc.dropped;
      console.log(`  ch ${pad2(n)}: dropped ${trunc.dropped} chars after the answer key (back matter)`);
    }
    const parsed = parseMcqSection(trunc.body);
    if (parsed.error) throw new Error(`Ch ${pad2(n)}: ${parsed.error}`);
    for (const e of parsed.errors) mcqTotals.parseErrors.push(`Ch ${pad2(n)} ${e}`);
    if (parsed.mcqs.length !== MCQS_PER_CHAPTER) {
      mcqTotals.parseErrors.push(`Ch ${pad2(n)}: ${parsed.mcqs.length} MCQs (want ${MCQS_PER_CHAPTER})`);
    }
    mcqTotals.chapters++;
    mcqTotals.questions += parsed.mcqs.length;
    if (SAMPLE && [1, 24, 47].includes(n)) {
      for (const m of parsed.mcqs.slice(0, 2)) {
        console.log(
          `      Q${m.n}: ${m.question.slice(0, 110)}\n` +
            `        ${m.options.map((o, k) => (k === m.correctIndex ? `[${o}]` : o)).join(" | ").slice(0, 240)}`
        );
      }
    }
    await pushRow({
      no: n,
      title: normalizeChapterTitle(rawTitle, n),
      bookTitle: rawTitle,
      unitNumber: UNIT_OF_CHAPTER(n),
      type: "THEORY",
      tag: `ch-${pad2(n)}`,
      tags: ["BVSC", SUBJECT_CODE, "theory", `ch-${pad2(n)}`],
      body: trunc.body,
      mcqs: parsed.mcqs,
      mockKind: "chapter",
    });
  }

  console.log(
    `\ntotals: ${rows.length} rows (${rows.filter((r) => r.type === "THEORY").length} theory + ` +
      `${rows.filter((r) => r.type === "PRACTICAL").length} practical), ${totalSections} sections, ` +
      `html=${totalHtml} chars, images uploaded=${totalUploaded} pending=${totalPending}, ` +
      `MCQs=${mcqTotals.questions} across ${mcqTotals.chapters} question banks, ` +
      `back matter dropped=${totalDropped} chars`
  );
  if (mcqTotals.parseErrors.length) {
    console.log(`\nMCQ parse problems (${mcqTotals.parseErrors.length}):`);
    for (const e of mcqTotals.parseErrors.slice(0, 60)) console.log("  - " + e);
  }

  // ── Plan validation ───────────────────────────────────────────────────────
  const th = rows.filter((r) => r.type === "THEORY").length;
  const pr = rows.filter((r) => r.type === "PRACTICAL").length;
  if (rows.length !== EXPECTED_CHAPTERS) {
    throw new Error(`plan mismatch: ${rows.length} rows (want ${EXPECTED_CHAPTERS})`);
  }
  if (th !== THEORY_TOTAL || pr !== PRACTICAL_TOTAL) {
    throw new Error(`plan mismatch: ${th} theory (want ${THEORY_TOTAL}) / ${pr} practical (want ${PRACTICAL_TOTAL})`);
  }
  const thUnits = new Set(rows.map((r) => r.unitNumber));
  if (thUnits.size !== 6 || [...thUnits].some((u) => u < 1 || u > 6)) {
    throw new Error(`rows cover ${thUnits.size} units (${[...thUnits].sort().join(",")}), expected 1..6`);
  }
  const tags = rows.map((r) => r.tag);
  if (new Set(tags).size !== tags.length) throw new Error("duplicate chapter tag");
  if (mcqTotals.chapters !== MCQ_CHAPTERS) {
    throw new Error(`expected MCQ banks in ${MCQ_CHAPTERS} chapters, found ${mcqTotals.chapters}`);
  }
  if (mcqTotals.questions !== EXPECTED_MCQS) {
    throw new Error(`parsed ${mcqTotals.questions} MCQs, expected ${EXPECTED_MCQS} — format changed?`);
  }
  if (mcqTotals.parseErrors.length) {
    throw new Error("some MCQ banks failed to parse — see problems list above");
  }
  if (totalSections !== EXPECTED_SECTIONS) {
    throw new Error(`plan mismatch: ${totalSections} sections (want ${EXPECTED_SECTIONS})`);
  }

  return rows;
}

// ── Mock test title ────────────────────────────────────────────────────────
// Must start with the subject code (reader/course prefix query) and carry
// "Ch-NN" matching the chapter's ch-NN tag; the topic goes in WITHOUT the
// "Chapter NN:" prefix (already there as "Ch-NN:").
function mockTitleFor(r) {
  const topic = r.bookTitle;
  const shortTopic = topic.length > 90 ? `${topic.slice(0, 89).trimEnd()}…` : topic;
  return `${SUBJECT_CODE} Ch-${pad2(r.no)}: ${shortTopic} - Mock Test (${r.mcqs.length} MCQs)`;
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
            meta: { script: "upload-bvsc-vsr.mjs", source: DOCX, replacedAt: new Date().toISOString() },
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
            author: AUTHOR,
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
          mockRows.push({
            title: mockTitleFor(r),
            description: `${r.title} — End-of-chapter multiple choice questions from the Veterinary Surgery and Radiology book (with answer key).`,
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
            description: m.description,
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
      id: true, title: true, unitNumber: true, type: true, tags: true, content: true,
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
  const broken = chapters.filter((c) => c._count.sections === 0 && c._count.mcqs === 0 && c.content.length < 200);
  const noMock = chapters.filter((c) => {
    const tag = (c.tags ?? []).map((t) => t.match(/^ch-(\d+)$/)).find(Boolean);
    if (!tag) return false;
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
  if (broken.length) console.log(`  WARN ${broken.length} chapter(s) with no sections, no MCQs and near-empty content`);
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

  // `--verify-only`: re-check the counts of an already-inserted book without
  // re-parsing the DOCX or touching R2.
  if (process.argv.includes("--verify-only")) {
    const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
    try {
      await verify(prisma, {
        chapters: EXPECTED_CHAPTERS,
        sections: EXPECTED_SECTIONS,
        mcqs: EXPECTED_MCQS,
        mocks: MCQ_CHAPTERS,
        theory: THEORY_TOTAL,
        practical: PRACTICAL_TOTAL,
      });
    } finally {
      await prisma.$disconnect();
    }
    console.log("\nDone.");
    return;
  }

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
