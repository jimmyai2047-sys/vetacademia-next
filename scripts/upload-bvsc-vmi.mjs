import "dotenv/config";
import mammoth from "mammoth";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Upload the B.V.Sc & A.H. II Professional Year "Veterinary Microbiology:
// A Textbook and Practical Manual" (Complete Book v17) into the site — the
// same pipeline as the upload-bvsc-lpm / -anatomy / -vph books.
//
//   Book  : 118 <h1> segments —
//             skip   : h1 0–7 front matter (Copyright, Preface,
//                      Acknowledgements, How to Use, The Syllabus, Contents,
//                      List of Tables, List of Figures)
//             theory : h1 8–92 → chapters 1–85, units from the book's own
//                                five Parts (I: ch 1–32 bacteriology,
//                                II: 33–41 mycology, III: 42–49 biotech,
//                                IV: 50–65 immunology, V: 66–85 virology),
//                                tags ch-01…ch-85
//                      h1 93 "Part VI: Practical Manual" intro rides on
//                                Practical 1; h1 94/96/98/100/102 → the five
//                                practical sections (units 1–5), tags
//                                ch-86…ch-90 (reader mock binding needs a
//                                ch-NN tag), MCQs from their "Question bank —
//                                Section N" h1 (95/97/99/101/103)
//                      h1 104 "Part VII: Revision Aids" intro rides on
//                                Section 1; h1 105–111 (+ glossary children
//                                112–115 merged) + 116 + 117 → nine revision
//                                chapters in unit 6, tags rev-01…rev-09
//   Rows  : 99 Chapter rows (94 THEORY + 5 PRACTICAL) split on <h2> into
//           ChapterSection "lectures"; titles are zero-padded ("Chapter 01:",
//           "Practical 1:", "Section N:") so the UI's
//           [{ unitNumber }, { title }] ordering sorts correctly inside a
//           unit. Tags ["BVSC","BVSC-VMI-201","theory|practical","ch-NN"].
//   MCQs  : every chapter ends with an <h2>Question bank</h2> holding
//           "Table N.M: Multiple choice question bank with answer key" — a
//           4-column table (No. | Question | Options | Answer), options as
//           "A) … B) … C) … D) …" with the correct one bolded, Answer cell =
//           the letter (sometimes "B — gloss"). Each practical question bank
//           uses the identical table. Those 90 × 20 = 1800 MCQs become
//             (a) ChapterMcq rows → /reader/[id]/practice, and
//             (b) one MockTest + 20 Question rows per chapter, titled
//                 "BVSC-VMI-201 Ch-NN: <topic> - Mock Test (20 MCQs)" →
//                 the "Chapter Mock Test" card at the end of that chapter
//                 (reader matches it through the ch-NN tag / "Ch-NN" title).
//           MCQ text also stays visible in the chapter content (AHDP rule).
//   Images: embedded figures re-encoded to WebP (q85, max 1600px) straight to
//           R2 (media.vetacademia.in/chapters/bvsc-micro/) with immutable
//           cache headers — never through the Next.js server.
//
// Usage:
//   node scripts/upload-bvsc-vmi.mjs                 # DRY RUN (default)
//   node scripts/upload-bvsc-vmi.mjs --write         # insert into the DB
//   node scripts/upload-bvsc-vmi.mjs --write --force # replace + snapshot
//
// Safety: without --write nothing is written (no DB, no R2). Without --force a
// subject that already holds real chapters aborts instead of being replaced;
// every replaced chapter is snapshotted to ChapterRevision (reason "replace").
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = "cmsqtr8ts005cwwk5jbqll2sg"; // B.V.Sc & A.H. | Veterinary Microbiology
const SUBJECT_CODE = "BVSC-VMI-201";
const PROGRAMME_ID = "cmsqtq5k00001wwk5lrs3dpz5"; // B.V.Sc & A.H.
const AUTHOR = "Dr. Ashok Baindha";
const DOCX =
  "D:/Preparation for Competitive Examinations/Books/B.V.Sc & A.H/Veterinary Microbiology/Veterinary_Microbiology_BVSc_Complete_Book_v17.docx";

const WRITE = process.argv.includes("--write");
const DRY_RUN = !WRITE;
const FORCE = process.argv.includes("--force");
const SAMPLE = process.argv.includes("--sample");

const EXPECTED_H1 = 118; // 8 front matter + 85 chapters + 2 part headers + 10 practical + 13 revision
const CHAPTER_H1_FIRST = 8; // "Chapter 1: …"
const CHAPTER_H1_LAST = 92; // "Chapter 85: …"
const EXPECTED_BOOK_CHAPTERS = 85;
// [section h1, question-bank h1] per practical section (units 1–5)
const PRACTICAL_PAIRS = [
  [94, 95], [96, 97], [98, 99], [100, 101], [102, 103],
];
// Revision-aid h1s; #111 "Section 7: Glossary" swallows its four letter-range
// child h1s (#112–#115) as in-content headings.
const REVISION_H1 = [105, 106, 107, 108, 109, 110, 111, 116, 117];
const GLOSSARY_CHILDREN = [112, 113, 114, 115];
const PART_VI_H1 = 93; // "Part VI: Practical Manual" intro → Practical 1
const PART_VII_H1 = 104; // "Part VII: Revision Aids" intro → Section 1

const EXPECTED_CHAPTERS = 99; // 85 theory + 5 practical + 9 revision
const THEORY_TOTAL = 94; // 85 + 9 revision
const PRACTICAL_TOTAL = 5;
const MCQ_CHAPTERS = 90; // 85 chapters + 5 practical question banks
const MCQS_PER_CHAPTER = 20;
const EXPECTED_MCQS = MCQ_CHAPTERS * MCQS_PER_CHAPTER; // 1800
// Practical chapters continue the chapter numbering (86–90) so their mock
// tests bind through the same ch-NN tag mechanism as the theory chapters.
const PRACTICAL_CH_TAG_BASE = 86;
const EXPECTED_SECTIONS = 927; // section count produced by the plan (dry-run validated)

const IMG_PREFIX = "chapters/bvsc-micro/";
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";

// ── Book plan: chapter number → syllabus unit (the five Parts) ──────────────
const UNIT_OF_CHAPTER = (n) =>
  n <= 32 ? 1 : n <= 41 ? 2 : n <= 49 ? 3 : n <= 65 ? 4 : 5;

// ── Image pipeline ─────────────────────────────────────────────────────────
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const H2_RE = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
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

// ── Question-bank table parsing (chapters + practicals) ────────────────────
// Book format (one table per "Question bank" section, header row included):
//   | No. | Question | Options                              | Answer |
//   |  1  | stem…    | A) … B) … C) … D)  (correct bolded)   | B      |
// The Answer cell is the letter alone or "B — gloss text".
function splitOptionsCell(rawCell) {
  const txt = decode(plain(rawCell)).replace(/\s+/g, " ").trim();
  // Candidate markers: an A–D capital directly followed by ")" at the start of
  // the cell or after whitespace ("CO2)" inside option text stays unmarked
  // only when glued to a letter, so the greedy A→B→C→D walk below is used).
  const re = /(^|\s)([A-D])\)/g;
  const marks = [];
  let m;
  while ((m = re.exec(txt))) marks.push({ label: m[2], at: m.index + m[1].length });
  const chosen = [];
  let from = 0;
  for (const want of ["A", "B", "C", "D"]) {
    const found = marks.slice(from).find((k) => k.label === want);
    if (!found) return { error: `no ${want}) marker in "${txt.slice(0, 90)}"` };
    chosen.push(found);
    from = marks.indexOf(found) + 1;
  }
  const opts = chosen.map((k, i) => {
    const s = k.at + 2; // skip "X)"
    const e = i + 1 < chosen.length ? chosen[i + 1].at : txt.length;
    return txt.slice(s, e).replace(/\s+/g, " ").trim();
  });
  if (opts.some((o) => !o)) return { error: `empty option in "${txt.slice(0, 90)}"` };
  return { opts };
}

// The book bolds the correct option inside the Options cell — cross-check it
// against the Answer column (WARN only; the Answer column is authoritative).
function boldedOptionIndex(rawCell) {
  const runs = [...rawCell.matchAll(/<(strong|b)>([\s\S]*?)<\/\1>/gi)];
  if (runs.length !== 1) return null;
  const before = decode(plain(rawCell.slice(0, runs[0].index)));
  const started = [...before.matchAll(/(^|\s)[A-D]\)/g)].length;
  // The book writes "B) <b>text</b>", so the bolded option's own marker is
  // already counted → index = started - 1. When the bold covers the marker too
  // ("<b>B) text</b>") the count is the index as-is.
  const ownMarker = /^\s*\(?[A-D]\)/.test(decode(plain(runs[0][2])));
  const idx = ownMarker ? started : started - 1;
  return idx >= 0 && idx <= 3 ? idx : null; // 0-based option index, or null if unlocatable
}

function parseMcqTable(tableHtml) {
  const rows = [...tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  const out = [];
  const errors = [];
  const warnings = [];
  const seen = new Set();
  let first = true;
  for (const r of rows) {
    const cells = [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => c[1]);
    if (first) {
      first = false;
      if (/^no\.?$/i.test(decode(plain(cells[0] ?? "")))) continue; // header row
    }
    if (cells.length !== 4) {
      errors.push(`row has ${cells.length} cell(s), expected 4`);
      continue;
    }
    const n = Number(decode(plain(cells[0])).replace(/[^\d]/g, ""));
    if (!n || seen.has(n)) {
      errors.push(`bad/duplicate question number "${decode(plain(cells[0])).slice(0, 20)}"`);
      continue;
    }
    seen.add(n);
    const question = decode(plain(cells[1])).replace(/\s+/g, " ").trim();
    const split = splitOptionsCell(cells[2]);
    if (split.error) {
      errors.push(`Q${n}: ${split.error}`);
      continue;
    }
    const answerRaw = decode(plain(cells[3])).replace(/\s+/g, " ").trim();
    const am = answerRaw.match(/^\(?([A-D])\)?/i);
    if (!am) {
      errors.push(`Q${n}: bad answer "${answerRaw.slice(0, 40)}"`);
      continue;
    }
    const letter = am[1].toUpperCase();
    const correctIndex = "ABCD".indexOf(letter);
    const boldAt = boldedOptionIndex(cells[2]);
    if (boldAt !== null && boldAt !== correctIndex) {
      warnings.push(`Q${n}: bolded option ${"ABCD"[boldAt]} but answer ${letter}`);
    }
    if (!question) {
      errors.push(`Q${n}: empty question`);
      continue;
    }
    out.push({
      n,
      question,
      options: split.opts,
      correctIndex,
      explanation: `Correct answer — (${letter}) ${split.opts[correctIndex]}`,
    });
  }
  return { mcqs: out, errors, warnings };
}

// Chapter body → the table that follows its <h2>Question bank</h2>.
function parseChapterMcqs(body) {
  const heads = [...body.matchAll(H2_RE)];
  const head = heads.find((m) => /^question\s*bank/i.test(decode(plain(m[1]))));
  if (!head) return null;
  const after = body.slice(head.index + head[0].length);
  const table = after.match(/<table[^>]*>[\s\S]*?<\/table>/i);
  if (!table) return { mcqs: [], errors: ["no MCQ table after Question bank"], warnings: [] };
  return parseMcqTable(table[0]);
}

// Practical "Question bank — Section N" h1 segment → its single table.
function parsePracticalMcqs(segment) {
  const table = segment.match(/<table[^>]*>[\s\S]*?<\/table>/i);
  if (!table) return { mcqs: [], errors: ["no MCQ table in question-bank segment"], warnings: [] };
  return parseMcqTable(table[0]);
}

// "Chapter 12: Streptococcus …" → "Chapter 12: …" with a zero-padded number.
function normalizeChapterTitle(raw, n) {
  const rest = raw.replace(/^Chapter\s+\d{1,2}\s*:\s*/i, "").trim();
  return `Chapter ${pad2(n)}: ${rest}`.slice(0, 200);
}

// ── Build rows (no writes) ─────────────────────────────────────────────────
async function buildRows({ upload }) {
  console.log(`\n=== ${SUBJECT_CODE} | Veterinary Microbiology (B.V.Sc & A.H. II Year) ===`);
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
  const seg = (i) => html.slice(h1s[i].index + h1s[i][0].length, i + 1 < h1s.length ? h1s[i + 1].index : html.length);
  const segAfterH1 = (i) => html.slice(h1s[i].index + h1s[i][0].length, i + 1 < h1s.length ? h1s[i + 1].index : html.length);

  // Plan guards — catch a re-ordered/renamed source file before any parsing.
  if (!/^Chapter 1:/.test(h1Title(CHAPTER_H1_FIRST))) {
    throw new Error(`h1 #${CHAPTER_H1_FIRST} is "${h1Title(CHAPTER_H1_FIRST).slice(0, 60)}", expected "Chapter 1: …"`);
  }
  if (!/^Chapter 85:/.test(h1Title(CHAPTER_H1_LAST))) {
    throw new Error(`h1 #${CHAPTER_H1_LAST} is "${h1Title(CHAPTER_H1_LAST).slice(0, 60)}", expected "Chapter 85: …"`);
  }
  PRACTICAL_PAIRS.forEach(([sec], k) => {
    if (!new RegExp(`^Section ${k + 1}:`).test(h1Title(sec))) {
      throw new Error(`h1 #${sec} is "${h1Title(sec).slice(0, 60)}", expected "Section ${k + 1}: …"`);
    }
  });
  REVISION_H1.forEach((idx, k) => {
    if (!new RegExp(`^Section ${k + 1}:`).test(h1Title(idx))) {
      throw new Error(`h1 #${idx} is "${h1Title(idx).slice(0, 60)}", expected "Section ${k + 1}: …"`);
    }
  });

  const rows = [];
  const mcqTotals = { chapters: 0, questions: 0, parseErrors: [], warnings: [] };
  let totalUploaded = 0;
  let totalPending = 0;
  let totalSections = 0;
  let totalHtml = 0;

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

  // ── 85 theory chapters (h1 8–92) ────────────────────────────────────────
  for (let i = CHAPTER_H1_FIRST; i <= CHAPTER_H1_LAST; i++) {
    const rawTitle = h1Title(i);
    const n = Number((rawTitle.match(/^Chapter\s+(\d{1,2}):/) || [])[1]);
    if (n !== i - CHAPTER_H1_FIRST + 1) {
      throw new Error(`h1 #${i} is "${rawTitle.slice(0, 60)}", expected Chapter ${i - CHAPTER_H1_FIRST + 1}`);
    }
    const body = seg(i);
    const parsed = parseChapterMcqs(body);
    if (!parsed) {
      throw new Error(`Ch ${pad2(n)}: no "Question bank" section found`);
    }
    for (const e of parsed.errors) mcqTotals.parseErrors.push(`Ch ${pad2(n)} ${e}`);
    for (const w of parsed.warnings) mcqTotals.warnings.push(`Ch ${pad2(n)} ${w}`);
    if (parsed.mcqs.length !== MCQS_PER_CHAPTER) {
      mcqTotals.parseErrors.push(`Ch ${pad2(n)}: ${parsed.mcqs.length} MCQs (want ${MCQS_PER_CHAPTER})`);
    }
    mcqTotals.chapters++;
    mcqTotals.questions += parsed.mcqs.length;
    if (SAMPLE && [1, 40, 85].includes(n)) {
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
      bookTitle: rawTitle.replace(/^Chapter\s+\d{1,2}\s*:\s*/i, "").trim(),
      unitNumber: UNIT_OF_CHAPTER(n),
      type: "THEORY",
      tag: `ch-${pad2(n)}`,
      tags: ["BVSC", SUBJECT_CODE, "theory", `ch-${pad2(n)}`],
      body,
      mcqs: parsed.mcqs,
      mockKind: "chapter",
    });
  }

  // ── 5 practical chapters (Part VI) ──────────────────────────────────────
  PRACTICAL_PAIRS.forEach(([secIdx, qIdx], k) => {
    const unit = k + 1;
    const rawTitle = h1Title(secIdx); // "Section 1: Bacteriology Practicals (Unit 1)"
    const rest = rawTitle.replace(/^Section\s+\d+\s*:\s*/i, "").trim();
    const title = `Practical ${unit}: ${rest}`.slice(0, 200);
    // "Part VI: Practical Manual" intro rides on the first practical.
    const pre = k === 0 ? segAfterH1(PART_VI_H1) : "";
    const qTitle = h1Title(qIdx); // "Question bank — Section 1"
    const qSegment = seg(qIdx);
    const parsed = parsePracticalMcqs(qSegment);
    for (const e of parsed.errors) mcqTotals.parseErrors.push(`Practical ${unit} ${e}`);
    for (const w of parsed.warnings) mcqTotals.warnings.push(`Practical ${unit} ${w}`);
    if (parsed.mcqs.length !== MCQS_PER_CHAPTER) {
      mcqTotals.parseErrors.push(`Practical ${unit}: ${parsed.mcqs.length} MCQs (want ${MCQS_PER_CHAPTER})`);
    }
    mcqTotals.chapters++;
    mcqTotals.questions += parsed.mcqs.length;
    if (SAMPLE && unit === 1) {
      for (const m of parsed.mcqs.slice(0, 2)) {
        console.log(
          `      Q${m.n}: ${m.question.slice(0, 110)}\n` +
            `        ${m.options.map((o, i) => (i === m.correctIndex ? `[${o}]` : o)).join(" | ").slice(0, 240)}`
        );
      }
    }
    // body = exercises (with the Part VI intro before them); the question-bank
    // h1 segment is attached as its own section below (its <h1> is stripped so
    // the section title is not duplicated inside its own content).
    rows.push({
      body: undefined,
      _practical: {
        exerciseBody: pre + seg(secIdx),
        qbankTitle: qTitle,
        qbankContent: qSegment.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/i, ""),
      },
      no: PRACTICAL_CH_TAG_BASE + k,
      title,
      bookTitle: rest,
      unitNumber: unit,
      type: "PRACTICAL",
      tag: `ch-${pad2(PRACTICAL_CH_TAG_BASE + k)}`,
      tags: ["BVSC", SUBJECT_CODE, "practical", `ch-${pad2(PRACTICAL_CH_TAG_BASE + k)}`],
      mcqs: parsed.mcqs,
      mockKind: "practical",
    });
  });

  // ── 9 revision-aid chapters (Part VII, unit 6) ──────────────────────────
  for (let k = 0; k < REVISION_H1.length; k++) {
    const idx = REVISION_H1[k];
    const rawTitle = h1Title(idx);
    const pre = k === 0 ? segAfterH1(PART_VII_H1) : "";
    // The glossary's four letter-range h1s ride inside Section 7's content as
    // in-content <h2>s (fixHeadings re-levels them).
    const children =
      idx === 111
        ? GLOSSARY_CHILDREN.map((c) => html.slice(h1s[c].index, c + 1 < h1s.length ? h1s[c + 1].index : html.length)).join("")
        : "";
    await pushRow({
      body: pre + seg(idx).replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/i, "") + children,
      no: 0,
      title: rawTitle.slice(0, 200),
      bookTitle: rawTitle,
      unitNumber: 6,
      type: "THEORY",
      tag: `rev-${pad2(k + 1)}`,
      tags: ["BVSC", SUBJECT_CODE, "theory", `rev-${pad2(k + 1)}`],
      mcqs: [],
      mockKind: null,
    });
  }

  // Process the deferred practical rows (exercise body + question bank section).
  for (const r of rows.filter((x) => x._practical)) {
    const p = r._practical;
    const sections = splitSections(p.exerciseBody);
    const processed = [];
    let imgs = 0;
    let pending = 0;
    const handle = async (title, rawContent) => {
      const fixed = fixHeadings(rawContent);
      const up = await uploadImages(fixed, { upload });
      imgs += up.uploaded; pending += up.pending;
      processed.push({ title, content: up.html });
    };
    if (sections.length === 0) {
      await handle("Content", p.exerciseBody);
    } else {
      for (const s of sections) await handle(s.title, s.content);
    }
    await handle(p.qbankTitle, p.qbankContent);

    const sanitized = processed.map((x) => ({ ...x, content: sanitize(x.content) }));
    const bad = sanitized.filter((x) => /<h[5-6][\s>]/i.test(x.content));
    if (bad.length) throw new Error(`${r.title}: <h5>/<h6> survived sanitizing`);
    const art = ARTIFACTS.filter((a) => sanitized.some((x) => x.content.includes(a)));
    if (art.length) console.log(`  WARN ${r.title}: artifacts left: ${art.join(", ")}`);

    const totalLen = sanitized.reduce((s, x) => s + x.content.length, 0);
    totalHtml += totalLen;
    totalUploaded += imgs;
    totalPending += pending;
    totalSections += sanitized.length;

    Object.assign(r, {
      description: plain(sanitized[0].content).slice(0, 300),
      content: "",
      sections: sanitized.map((x, i) => ({ title: x.title, content: x.content, order: i })),
      imgs,
      pending,
      tables: sanitized.reduce((s, x) => s + countTag(x.content, "table"), 0),
      _practical: undefined,
    });

    console.log(
      `  u${String(r.unitNumber).padStart(2)} [PR]     ${r.tag.padEnd(6)} ${r.title.slice(0, 54).padEnd(54)} ` +
        `sec=${String(sanitized.length).padStart(2)} html=${String(totalLen).padStart(7)} ` +
        `tbl=${String(r.tables).padStart(3)} img=${upload ? imgs : pending} mcq=${r.mcqs.length}`
    );
  }

  console.log(
    `\ntotals: ${rows.length} rows (${rows.filter((r) => r.type === "THEORY").length} theory + ` +
      `${rows.filter((r) => r.type === "PRACTICAL").length} practical), ${totalSections} sections, ` +
      `html=${totalHtml} chars, images uploaded=${totalUploaded} pending=${totalPending}, ` +
      `MCQs=${mcqTotals.questions} across ${mcqTotals.chapters} question banks`
  );
  if (mcqTotals.parseErrors.length) {
    console.log(`\nMCQ parse problems (${mcqTotals.parseErrors.length}):`);
    for (const e of mcqTotals.parseErrors.slice(0, 60)) console.log("  - " + e);
  }
  if (mcqTotals.warnings.length) {
    console.log(`\nMCQ bold/answer mismatches (${mcqTotals.warnings.length}):`);
    for (const w of mcqTotals.warnings.slice(0, 30)) console.log("  - " + w);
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
  const thUnits = new Set(rows.filter((r) => r.type === "THEORY").map((r) => r.unitNumber));
  if (thUnits.size !== 6 || [...thUnits].some((u) => u < 1 || u > 6)) {
    throw new Error(`theory rows cover ${thUnits.size} units (${[...thUnits].sort().join(",")}), expected 1..6`);
  }
  const prUnits = new Set(rows.filter((r) => r.type === "PRACTICAL").map((r) => r.unitNumber));
  if (prUnits.size !== 5) throw new Error(`practical rows cover ${prUnits.size} units, expected 5`);
  const tags = rows.map((r) => r.tag);
  if (new Set(tags).size !== tags.length) throw new Error("duplicate chapter tag");
  if (mcqTotals.chapters !== MCQ_CHAPTERS) {
    throw new Error(`expected MCQ tables in ${MCQ_CHAPTERS} sections, found ${mcqTotals.chapters}`);
  }
  if (mcqTotals.questions !== EXPECTED_MCQS) {
    throw new Error(`parsed ${mcqTotals.questions} MCQs, expected ${EXPECTED_MCQS} — table format changed?`);
  }
  if (mcqTotals.parseErrors.length) {
    throw new Error("some question banks failed to parse — see problems list above");
  }

  return rows;
}

// ── Mock test title ────────────────────────────────────────────────────────
// Must start with the subject code (reader/course prefix query) and carry
// "Ch-NN" matching the chapter's ch-NN tag; the topic goes in WITHOUT the
// "Chapter NN:" / "Practical N:" prefix (already there as "Ch-NN:").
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
            meta: { script: "upload-bvsc-vmi.mjs", source: DOCX, replacedAt: new Date().toISOString() },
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
            chapterTitle: r.title,
            title: mockTitleFor(r),
            description:
              r.mockKind === "practical"
                ? `${r.title} — Multiple choice questions from the practical manual question bank (with answer key).`
                : `${r.title} — End-of-chapter multiple choice questions from the Veterinary Microbiology book (with answer key).`,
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
    if (!tag) return false; // revision chapters carry no mock by design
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
