import "dotenv/config";
import mammoth from "mammoth";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Upload the B.V.Sc. & A.H. "Veterinary Physiology" book
// (I Professional Year, MSVE-2016, First Edition 2026) into the site.
//
//   Book  : 62 <h1> segments —
//             skip   : Preface, How to Use This Book, Course Outcomes,
//                      Course Syllabus, Teaching Schedule (Theory),
//                      Practical Syllabus and Chapter Map, Contents, Index
//                      (7 front matter + 1 index = 8)
//             theory : H1 7–56  → chapters 1–50, units from the book's own
//                                4-unit syllabus (1: ch 1–18, 2: 19–28,
//                                3: 29–38, 4: 39–50), tags ch-01…ch-50
//                      H1 57–60 → Appendices A–D, units 5–8, tags ap-01…ap-04
//             pract  : built from the "Practical Syllabus and Chapter Map"
//                      table (one chapter per syllabus unit, units 1–4,
//                      tags pr-01…pr-04) — replaces the 4 placeholder stubs.
//   Rows  : one Chapter row per segment (54) + 4 practical chapters = 58,
//           each split on <h2> into ChapterSection "lectures"; tags
//           ["BVSC","BVSC-VPH-101","theory|practical","ch-NN|ap-NN|pr-NN"].
//           Titles are prefixed "Chapter NN: " (zero-padded) so the UI's
//           [{ unitNumber }, { title }] ordering puts chapters 1…18 in order
//           inside Unit 1.
//   MCQs  : every one of the 50 chapters ends with "N.M Multiple Choice
//           Questions" — 20 stems "1.  …", options "(a) … (b) … (c) … (d) …"
//           in one or two paragraphs, and "Answer key: 1–(a) 2–(c) …" (en
//           dash). Those become (a) ChapterMcq rows -> /reader/[id]/practice
//           and (b) one MockTest + 20 Question rows per chapter, titled
//           "BVSC-VPH-101 Ch-NN: <topic> - Mock Test (20 MCQs)" so the reader
//           binds them to the chapter through its ch-NN tag.
//   Images: embedded figures are re-encoded to WebP (q85, max 1600px) and go
//           straight to R2 (media.vetacademia.in/chapters/bvsc-vph/) with
//           immutable cache headers — never through the Next.js server.
//
// Usage:
//   node scripts/upload-bvsc-vph.mjs                 # DRY RUN (default)
//   node scripts/upload-bvsc-vph.mjs --write         # insert into the DB
//   node scripts/upload-bvsc-vph.mjs --write --force # replace + snapshot
//
// Safety: without --write nothing is written (no DB, no R2). Without --force a
// subject that already holds real chapters aborts instead of being replaced;
// every replaced chapter is snapshotted to ChapterRevision (reason "replace").
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = "cmsqtr1ff004cwwk5wbrxmfm5"; // B.V.Sc & A.H. | Veterinary Physiology
const SUBJECT_CODE = "BVSC-VPH-101";
const PROGRAMME_ID = "cmsqtq5k00001wwk5lrs3dpz5"; // B.V.Sc & A.H.
const AUTHOR = "Dr. Ashok Baindha";
const DOCX =
  "D:/Preparation for Competitive Examinations/Books/B.V.Sc & A.H/Veterinary Physiology/BVSc_Veterinary_Physiology_Publication_Final.docx";

const WRITE = process.argv.includes("--write");
const DRY_RUN = !WRITE;
const FORCE = process.argv.includes("--force");

const EXPECTED_H1 = 62; // total <h1> segments in the document
const FRONT_MATTER_H1 = 7; // Preface … Contents
const CHAPTER_H1_FIRST = 7; // first numbered chapter
const CHAPTER_H1_LAST = 56; // chapter 50
const APPENDIX_H1_FIRST = 57; // Appendix A
const APPENDIX_H1_LAST = 60; // Appendix D
const EXPECTED_CHAPTERS = 58; // 50 chapters + 4 appendices + 4 practicals
const THEORY_TOTAL = 54; // 50 chapters + 4 appendices
const PRACTICAL_TOTAL = 4; // one per syllabus unit
const MCQ_CHAPTERS = 50; // chapters 1–50 only
const EXPECTED_MCQS = 1000; // 20 per chapter × 50
const IMG_PREFIX = "chapters/bvsc-vph/";
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";

// The book's own Course Syllabus / Contents: four units, 50 chapters.
const UNIT_OF_CHAPTER = (n) => (n <= 18 ? 1 : n <= 28 ? 2 : n <= 38 ? 3 : 4);
const UNIT_NAMES = [
  "Blood, Cardiovascular, Nervous and Muscular Systems",
  "Digestive and Respiratory Systems",
  "Excretory and Endocrine Systems",
  "Reproduction, Lactation, Growth and Environmental Physiology",
];
const APPENDIX_LETTERS = ["A", "B", "C", "D"];

// ── Image pipeline ─────────────────────────────────────────────────────────
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const H2_RE = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
const ARTIFACTS = ["HYPERLINK", "mso-", "MERGEFORMAT", "PAGEREF"];

const pad2 = (n) => String(n).padStart(2, "0");

// ── Book plan: derived from the <h1> position (the titles carry no number) ──
// Returns per-h1 metadata, or null for segments we skip (front matter, index).
function planForH1(idx, rawTitle) {
  if (idx >= CHAPTER_H1_FIRST && idx <= CHAPTER_H1_LAST) {
    const no = idx - CHAPTER_H1_FIRST + 1;
    return {
      kind: "THEORY",
      unit: UNIT_OF_CHAPTER(no),
      no,
      parseMcqs: true,
      titlePrefix: `Chapter ${pad2(no)}: `,
      tag: `ch-${pad2(no)}`,
    };
  }
  if (idx >= APPENDIX_H1_FIRST && idx <= APPENDIX_H1_LAST) {
    const n = idx - APPENDIX_H1_FIRST;
    return {
      kind: "THEORY",
      unit: 5 + n, // 5–8, after the four syllabus units
      no: 0,
      parseMcqs: false,
      titlePrefix: "",
      tag: `ap-${pad2(n + 1)}`,
      appendix: true,
      letter: APPENDIX_LETTERS[n],
    };
  }
  if (/Practical Syllabus and Chapter Map/i.test(rawTitle)) return "practical-table";
  return null;
}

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
        "vertical-align": [/^(top|middle|baseline|sub|super)$/],
        width: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto)$/],
        height: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|auto)$/],
        border: [/^(\d+(\.\d+)?(px|em|rem|pt|%)?|solid|dashed|dotted|none|auto|collapse|hidden)$/],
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

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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
      uploaded++;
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

// ── End-of-chapter MCQ parsing (English MSVE-2016 format) ──────────────────
// <h2>N.M Multiple Choice Questions</h2>
//   <p>1.  stem</p><p>(a) … (b) … (c) … (d) …</p>      (options may wrap to 2 <p>)
//   …
//   <p><strong>Answer key:</strong> 1–(a)   2–(c) …</p>
// The section ends at the next <h2> ("N.M Short Answer Questions", …).
function parseChapterMcqs(body) {
  const heads = [...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)];
  const head = heads.find((m) => /multiple choice/i.test(decode(plain(m[1]))));
  if (!head) return null;
  const next = heads.find((m) => m.index > head.index);
  const region = body.slice(head.index + head[0].length, next ? next.index : body.length);

  // Split at the paragraph that STARTS with the key (the instruction line in
  // the heading already mentions questions, so search paragraphs only).
  let keyPos = -1;
  for (const m of region.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    if (/^\s*Answer\s*key/i.test(decode(plain(m[1])))) {
      keyPos = m.index;
      break;
    }
  }
  const qRegion = keyPos > -1 ? region.slice(0, keyPos) : region;
  const keyRegion = keyPos > -1 ? region.slice(keyPos) : "";

  const paras = [...qRegion.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => decode(plain(m[1])));
  const questions = [];
  let cur = null;
  for (const t of paras) {
    const qm = t.match(/^\s*(?:Q\s*)?(\d{1,3})\s*[.)]\s+(.*)$/);
    if (qm) {
      if (cur) questions.push(cur);
      cur = { n: Number(qm[1]), text: qm[2].trim(), optsRaw: "" };
      continue;
    }
    if (!cur) continue;
    if (t) cur.optsRaw += " " + t; // option paragraph (possibly the 2nd half)
  }
  if (cur) questions.push(cur);

  const key = new Map();
  for (const m of decode(plain(keyRegion)).matchAll(/(\d{1,3})\s*[–—-]\s*\(([a-dA-D])\)/g)) {
    key.set(Number(m[1]), m[2].toLowerCase());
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
    const txt = q.optsRaw.replace(/\s+/g, " ").trim();
    const marks = [...txt.matchAll(/\(\s*([a-dA-D])\s*\)/g)];
    if (marks.length !== 4) {
      errors.push(`Q${q.n}: ${marks.length} option markers in "${txt.slice(0, 90)}"`);
      continue;
    }
    const labels = marks.map((m) => m[1].toLowerCase());
    if (labels.join("") !== "abcd") {
      errors.push(`Q${q.n}: option labels out of order (${labels.join(",")})`);
      continue;
    }
    const opts = marks.map((mk, i) => {
      const s = mk.index + mk[0].length;
      const e = i + 1 < marks.length ? marks[i + 1].index : txt.length;
      return txt.slice(s, e).replace(/\s+/g, " ").trim();
    });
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
      question: q.text.replace(/\*\*/g, "").trim(),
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

// ── Practical chapters (from the front-matter "Practical Syllabus and
//    Chapter Map" table: Unit | Practical exercise | Chapter(s)) ────────────
function buildPracticalRows(seg) {
  const table = seg.match(/<table[\s\S]*?<\/table>/i);
  if (!table) throw new Error("Practical Syllabus table not found in the source");
  const preTable = seg.slice(0, table.index).match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const intro = preTable ? decode(plain(preTable[1])) : "";

  const rows = [];
  for (const tr of table[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
    const cells = [...tr[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => decode(plain(c[1])));
    if (cells.length < 3) continue;
    if (/^unit$/i.test(cells[0])) continue; // header row
    if (!/^[1-4]$/.test(cells[0])) continue;
    rows.push({ unit: Number(cells[0]), exercise: cells[1], chapters: cells[2] });
  }
  if (rows.length < 20) throw new Error(`only ${rows.length} practical rows parsed — table shape changed?`);

  const out = [];
  for (let u = 1; u <= 4; u++) {
    const mine = rows.filter((r) => r.unit === u);
    if (!mine.length) throw new Error(`no practical exercises for unit ${u}`);
    const html =
      (intro ? `<p>${esc(intro)}</p>` : "") +
      `<p><strong>Chapter(s)</strong> = the chapter in which the principle and method of the exercise are explained. ` +
      `Record the date and teacher's signature for each exercise in your practical record book (Appendix B).</p>` +
      `<table><thead><tr><th>Practical exercise</th><th>Chapter(s)</th></tr></thead><tbody>` +
      mine.map((r) => `<tr><td>${esc(r.exercise)}</td><td>${esc(r.chapters)}</td></tr>`).join("") +
      `</tbody></table>`;
    out.push({
      title: `Unit ${u} Practical — ${UNIT_NAMES[u - 1]}`,
      unitNumber: u,
      type: "PRACTICAL",
      tags: ["BVSC", SUBJECT_CODE, "practical", `pr-${pad2(u)}`],
      description: intro.slice(0, 300),
      content: sanitize(html),
      sections: [],
      mcqs: [],
      imgs: 0,
      pending: 0,
      tables: countTag(sanitize(html), "table"),
    });
  }
  return { rows: out, exerciseCount: rows.length };
}

// ── Build rows (no writes) ─────────────────────────────────────────────────
async function buildRows({ upload }) {
  console.log(`\n=== ${SUBJECT_CODE} | Veterinary Physiology (B.V.Sc. & A.H. I Professional Year) ===`);
  console.log("source:", DOCX);
  const buffer = readFileSync(DOCX);
  console.log(`read ${(buffer.length / 1024 / 1024).toFixed(1)} MB, converting with mammoth...`);
  const t0 = Date.now();
  const { value: html } = await mammoth.convertToHtml({ buffer }, { convertImage: mammoth.images.dataUri });
  console.log(
    `converted in ${((Date.now() - t0) / 1000).toFixed(1)}s | html=${html.length} chars | ` +
      `imgs=${(html.match(/<img/gi) || []).length} | tables=${(html.match(/<table/gi) || []).length}`
  );

  const h1s = [...html.matchAll(H1_RE)];
  if (h1s.length !== EXPECTED_H1) {
    throw new Error(`expected ${EXPECTED_H1} <h1> headings, found ${h1s.length} — wrong source file?`);
  }

  const rows = [];
  const mcqTotals = { chapters: 0, questions: 0, parseErrors: [] };
  let totalUploaded = 0;
  let totalPending = 0;
  let totalSections = 0;
  let totalHtml = 0;
  let skipped = 0;
  let practicalSeg = null;

  for (let i = 0; i < h1s.length; i++) {
    const start = h1s[i].index + h1s[i][0].length;
    const end = i + 1 < h1s.length ? h1s[i + 1].index : html.length;
    const rawTitle = plain(h1s[i][1]).replace(/\s+/g, " ").trim().slice(0, 300);
    const meta = planForH1(i, rawTitle);

    if (meta === "practical-table") {
      skipped++;
      practicalSeg = html.slice(start, end);
      console.log(`  -- hold [practical table]: ${rawTitle.slice(0, 70)}`);
      continue;
    }
    if (!meta) {
      skipped++;
      console.log(`  -- skip [${i >= EXPECTED_H1 - 1 ? "index" : "front matter"}]: ${rawTitle.slice(0, 70)}`);
      continue;
    }

    const body = html.slice(start, end);
    const title = meta.appendix ? rawTitle : `${meta.titlePrefix}${rawTitle}`;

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

    // End-of-chapter MCQs → ChapterMcq rows + one MockTest (chapters 1–50 only;
    // the appendices and the practical chapters carry no answer key).
    let mcqs = [];
    if (meta.parseMcqs) {
      const parsed = parseChapterMcqs(body);
      if (!parsed) {
        mcqTotals.parseErrors.push(`Ch ${meta.no}: no "Multiple Choice Questions" section found`);
      } else {
        mcqs = parsed.mcqs;
        for (const e of parsed.errors) mcqTotals.parseErrors.push(`Ch ${meta.no}: ${e}`);
        if (mcqs.length === 0) mcqTotals.parseErrors.push(`Ch ${meta.no}: 0 MCQs parsed (key had ${parsed.keySize})`);
        mcqTotals.chapters++;
        mcqTotals.questions += mcqs.length;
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
      title,
      unitNumber: meta.unit,
      type: meta.kind,
      tags: ["BVSC", SUBJECT_CODE, "theory", meta.tag],
      description: plain(sanitized[0].content).slice(0, 300),
      content,
      sections: sectionsOut.map((p, k) => ({ title: p.title, content: p.content, order: k })),
      mcqs,
      no: meta.no,
      imgs,
      pending,
      tables: sanitized.reduce((s, p) => s + countTag(p.content, "table"), 0),
    });

    console.log(
      `  u${String(meta.unit).padStart(2)} [${meta.kind === "THEORY" ? "TH" : "PR"}] ` +
        `${meta.tag.padEnd(6)} ${title.slice(0, 56).padEnd(56)} sec=${String(sectionsOut.length).padStart(2)} ` +
        `html=${String(totalLen).padStart(7)} tbl=${String(rows[rows.length - 1].tables).padStart(3)} ` +
        `img=${upload ? imgs : pending} mcq=${mcqs.length}`
    );
  }

  // Practical chapters — one per syllabus unit, from the front-matter table.
  if (!practicalSeg) throw new Error("Practical Syllabus and Chapter Map segment not found");
  const practical = buildPracticalRows(practicalSeg);
  rows.push(...practical.rows);
  for (const r of practical.rows) {
    console.log(
      `  u${String(r.unitNumber).padStart(2)} [PR] ${r.tags[3].padEnd(6)} ` +
        `${r.title.slice(0, 56).padEnd(56)} sec=00 html=${String(r.content.length).padStart(7)} ` +
        `tbl=${String(r.tables).padStart(3)} img=0 mcq=0`
    );
  }
  console.log(`  -- built ${practical.rows.length} practical chapters from ${practical.exerciseCount} exercises`);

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

  // Uniqueness: unit numbers repeat across theory/practical on purpose (both
  // UIs group by type first) — but a (unit, title) pair must be unique inside
  // a type, because that pair is what the UIs sort by.
  for (const kind of ["THEORY", "PRACTICAL"]) {
    const list = rows.filter((r) => r.type === kind).map((r) => `${r.unitNumber}|${r.title}`);
    if (new Set(list).size !== list.length) {
      throw new Error(`duplicate unitNumber+title inside ${kind} (ordering would be unstable)`);
    }
  }

  const th = rows.filter((r) => r.type === "THEORY").length;
  const pr = rows.filter((r) => r.type === "PRACTICAL").length;
  if (th !== THEORY_TOTAL || pr !== PRACTICAL_TOTAL) {
    throw new Error(`plan mismatch: ${th} theory (want ${THEORY_TOTAL}) / ${pr} practical (want ${PRACTICAL_TOTAL})`);
  }
  if (rows.length !== EXPECTED_CHAPTERS) {
    throw new Error(`plan mismatch: ${rows.length} chapters (want ${EXPECTED_CHAPTERS})`);
  }
  if (skipped !== EXPECTED_H1 - EXPECTED_CHAPTERS + PRACTICAL_TOTAL) {
    throw new Error(
      `expected ${EXPECTED_H1 - EXPECTED_CHAPTERS + PRACTICAL_TOTAL} skipped segments, skipped ${skipped}`
    );
  }
  if (mcqTotals.chapters !== MCQ_CHAPTERS) {
    throw new Error(`expected MCQ sections in ${MCQ_CHAPTERS} chapters, found ${mcqTotals.chapters}`);
  }
  if (mcqTotals.questions !== EXPECTED_MCQS) {
    throw new Error(
      `only ${mcqTotals.questions} MCQs parsed across ${mcqTotals.chapters} chapters ` +
        `(want ${EXPECTED_MCQS}) — answer-key format mismatch?`
    );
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
            meta: { script: "upload-bvsc-vph.mjs", source: DOCX, replacedAt: new Date().toISOString() },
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
          // Topic = the title without its "Chapter NN: " prefix, kept short so
          // the mock list stays readable for the longest chapter names.
          const topic = r.title.replace(/^Chapter\s*\d+\s*:\s*/i, "");
          const shortTopic = topic.length > 90 ? `${topic.slice(0, 89).trimEnd()}…` : topic;
          mockRows.push({
            chapterTitle: r.title,
            title: `${SUBJECT_CODE} Ch-${pad2(r.no)}: ${shortTopic} - Mock Test (${r.mcqs.length} MCQs)`,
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
            description: `${m.chapterTitle} — end-of-chapter multiple choice questions from the book, with the answer key.`,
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
    orderBy: { title: "asc" },
  });
  console.log(
    `\nVERIFY: ${chapters.length} chapters, ` +
      `${chapters.reduce((s, c) => s + c._count.sections, 0)} sections, ` +
      `${chapters.reduce((s, c) => s + c._count.mcqs, 0)} ChapterMcqs, ${mocks.length} mock tests`
  );
  for (const c of chapters.slice(0, 70)) {
    console.log(
      `  u${String(c.unitNumber).padStart(2)} ${c.type === "PRACTICAL" ? "PR" : "TH"} ` +
        `${(c.tags.find((t) => /^(ch|ap|pr)-/.test(t)) ?? "").padEnd(6)} ` +
        `${c.title.slice(0, 56).padEnd(56)} sec=${String(c._count.sections).padStart(2)} ` +
        `mcq=${String(c._count.mcqs).padStart(3)} ${c.id}`
    );
  }
  for (const m of mocks.slice(0, 55)) {
    console.log(`  MOCK ${String(m._count.questions).padStart(3)}q ${m.title.slice(0, 96)}`);
  }
  const theory = chapters.filter((c) => c.type !== "PRACTICAL");
  const practical = chapters.filter((c) => c.type === "PRACTICAL");
  const gotSections = chapters.reduce((s, c) => s + c._count.sections, 0);
  const gotMcqs = chapters.reduce((s, c) => s + c._count.mcqs, 0);
  const gotMockQs = mocks.reduce((s, m) => s + m._count.questions, 0);
  console.log(
    `  chapters=${chapters.length}/${want.chapters} sections=${gotSections}/${want.sections} ` +
      `mcqs=${gotMcqs}/${want.mcqs} mocks=${mocks.length}/${want.mocks} mockQuestions=${gotMockQs}/${want.mcqs}\n` +
      `  theory=${theory.length}/${want.theory}, practical=${practical.length}/${want.practical}`
  );
  const mismatch =
    chapters.length !== want.chapters ||
    gotSections !== want.sections ||
    gotMcqs !== want.mcqs ||
    mocks.length !== want.mocks ||
    gotMockQs !== want.mcqs ||
    theory.length !== want.theory ||
    practical.length !== want.practical;
  if (mismatch) throw new Error("VERIFY FAILED — counts differ from the plan above");

  // Every mock must bind to a chapter through its Ch-NN title ↔ ch-NN tag.
  const unbound = mocks.filter((m) => {
    const no = Number(m.title.match(/\bch\s*[-–—]?\s*0*(\d+)/i)?.[1]);
    return !chapters.some((c) => c.tags.some((t) => t === `ch-${pad2(no)}`));
  });
  if (unbound.length) {
    throw new Error(`${unbound.length} mock test(s) have no matching ch-NN chapter tag: ${unbound[0].title}`);
  }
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
