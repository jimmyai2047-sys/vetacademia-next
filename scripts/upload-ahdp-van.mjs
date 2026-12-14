import "dotenv/config";
import mammoth from "mammoth";
import { createHash, randomUUID } from "crypto";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Upload the AHDP "Introductory Veterinary Anatomy" book (I Year — Semester
// I & II) into the site.
//
//   Book  : 21 <h1> segments, front matter (before H1#0) dropped —
//             theory : अध्याय 1–6  → sem-1 (AHD-111), units 1–6
//                      अध्याय 7–17 → sem-2 (AHD-112), units 7–17
//             pract  : परिशिष्ट A (Practical book, AHD-111+112) — no sem tag
//                      (spans both semesters → renders unlabelled)
//             append : परिशिष्ट B/C/D → theory, untagged sem, units 18–20
//           Chapter numbers come from the divider paragraph BEFORE each <h1>
//           ("अध्याय N | Chapter N" / "परिशिष्ट X | Appendix X"), not from
//           the H1 text (H1s are bare titles here).
//   Rows  : one Chapter row per segment (21), each split on <h2>
//           into ChapterSection "lectures"; tags
//           ["AHDP","AHDP-VAN-101","theory|practical","sem-1|sem-2"?, "ch-NN"]
//           drive the semester-wise / theory-practical grouping. Titles are
//           prefixed "अध्याय N: " / "परिशिष्ट X: " (VPH style).
//           Each segment body ends with the NEXT chapter's divider block
//           (part header + "अध्याय N+1 | Chapter N+1") — stripped by
//           stripTrailer() so it never renders at the end of a chapter.
//   MCQs  : the book's own बहुविकल्पीय प्रश्न + उत्तर कुंजी of the 17 THEORY
//           chapters (अध्याय 1–17) become (a) ChapterMcq rows ->
//           /reader/[id]/practice and (b) one MockTest + Question rows per
//           chapter. Practical/appendix MCQs (if any) stay in the text only.
//           Format differs from VPH: questions are "Q1. …" (Q prefix, stem in
//           its own <p><strong>, options in a following <p> — either all four
//           in one paragraph or one paragraph each) and the key is an HTML
//           <table> of Qn / (letter) cell pairs — parseChapterMcqs reads the
//           table first and falls back to a text scan.
//   Images: embedded figures are re-encoded to WebP (q85, max 1600px) and go
//           straight to R2 (media.vetacademia.in/chapters/ahdp-van/) with
//           immutable cache headers — never through the Next.js server.
//
// Usage:
//   node scripts/upload-ahdp-van.mjs                 # DRY RUN (default)
//   node scripts/upload-ahdp-van.mjs --write         # insert into the DB
//   node scripts/upload-ahdp-van.mjs --write --force # replace + snapshot
//
// Safety: without --write nothing is written (no DB, no R2). Without --force a
// subject that already holds real chapters aborts instead of being replaced;
// every replaced chapter is snapshotted to ChapterRevision (reason "replace").
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = "cmsqtq66d0004wwk5lkehpux8"; // AHDP | Introductory Veterinary Anatomy
const SUBJECT_CODE = "AHDP-VAN-101";
const AHDP_PROGRAMME_ID = "cmsqtq5c90000wwk5zf459l7m";
const AUTHOR = "Dr. Ashok Baindha";
const DOCX =
  "D:/Preparation for Competitive Examinations/Books/A.H.D.P/Introductory Veterinary Anatomy/AHDP_Introductory_Veterinary_Anatomy.docx";

const WRITE = process.argv.includes("--write");
const DRY_RUN = !WRITE;
const FORCE = process.argv.includes("--force");

const EXPECTED_H1 = 21; // total <h1> segments in the document
const EXPECTED_CHAPTERS = 21; // 17 theory + 1 practical + 3 appendices
const THEORY_TOTAL = 20;
const PRACTICAL_TOTAL = 1;
const MCQ_CHAPTERS = 17; // अध्याय 1–17 only
const IMG_PREFIX = "chapters/ahdp-van/";
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";

// ── Image pipeline ─────────────────────────────────────────────────────────
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const H2_RE = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
// VAN nests the MCQ heading as <h3>बहुविकल्पीय प्रश्न (MCQs)</h3> inside the
// H2 पुनरावृत्ति प्रश्न — accept either level, but only a heading whose OWN
// text contains the word (the lazy span must not cross a sibling close tag).
const MCQ_HEAD_RE = /<(h2|h3)[^>]*>(?:(?!<\/\1>)[\s\S])*बहुविकल्पीय(?:(?!<\/\1>)[\s\S])*<\/\1>/i;
const ARTIFACTS = ["HYPERLINK", "mso-", "MERGEFORMAT", "PAGEREF"];

const pad2 = (n) => String(n).padStart(2, "0");

// ── Book plan: derived from the divider paragraph BEFORE each <h1> ──────────
// VAN's H1s are bare titles ("संधियाँ"); the chapter number lives in the
// divider paragraph immediately preceding the H1 ("अध्याय 4 | Chapter 4" /
// "परिशिष्ट A | Appendix A"). We take the LAST divider-style match in the
// region before the H1 (the real divider is the final paragraph there).
function planForDivider(pre, rawTitle) {
  const matches = [...pre.matchAll(/अध्याय\s*(\d{1,2})\s*\||परिशिष्ट\s*([A-Z])\s*\|/g)];
  if (!matches.length) return null;
  const m = matches[matches.length - 1];
  if (m[1]) {
    const n = Number(m[1]);
    if (n < 1 || n > 17) {
      throw new Error(`unexpected अध्याय number ${n} before "${rawTitle.slice(0, 60)}"`);
    }
    const sem = n <= 6 ? 1 : 2; // भाग-I (AHD-111) = ch 1–6, भाग-II (AHD-112) = ch 7–17
    return {
      kind: "THEORY", sem, unit: n, no: n, parseMcqs: true,
      tag: `ch-${pad2(n)}`, prefix: `अध्याय ${n}: `,
    };
  }
  const letter = m[2];
  if (letter === "A") {
    // Practical book covers AHD-111 + AHD-112 → no single semester.
    return { kind: "PRACTICAL", sem: null, unit: 1, no: 1, parseMcqs: false, tag: "pr-01", prefix: "परिशिष्ट A: " };
  }
  if (letter < "B" || letter > "D") throw new Error(`unexpected परिशिष्ट letter ${letter}`);
  const idx = letter.charCodeAt(0) - 64; // B=2, C=3, D=4
  return {
    kind: "THEORY", sem: null, unit: 16 + idx, no: 0, parseMcqs: false,
    tag: `ap-${pad2(idx - 1)}`, prefix: `परिशिष्ट ${letter}: `,
  };
}

// ── Strip the NEXT chapter's trailing divider block from a segment body ─────
// Every segment (except the last) ends with the following chapter's divider:
// either just "<p><strong>अध्याय N+1 | Chapter N+1</strong></p>", or a part
// header block first ("भाग-II / सेमेस्टर-II / सामान्य आंतरांग विज्ञान /
// General Splanchnology" before ch 7, "परिशिष्ट / Appendices / …" before the
// practical). Removing it keeps that bookkeeping out of the rendered content;
// the chapter number itself was already read from it by planForDivider().
const TRAILER_DIV_RE =
  /<p[^>]*><strong>\s*(?:अध्याय\s*\d{1,2}\s*\|[^<]*|परिशिष्ट\s*[A-Z]\s*\|[^<]*)<\/strong><\/p>\s*$/;
const TRAILER_PART_RE =
  /^(?:भाग[-–—\s]?[IVX]+|सेमेस्टर[-–—]?[IVX].*|परिशिष्ट|Appendices|प्रायोगिक पुस्तिका.*|Practical Manual.*|सामान्य आंतरांग विज्ञान|General Splanchnology)$/;

function stripTrailer(body) {
  const div = body.match(TRAILER_DIV_RE);
  if (!div) return body; // last segment — no trailing divider
  let rest = body.slice(0, div.index);
  // Peel part-header paragraphs sitting directly above the divider.
  for (;;) {
    const close = rest.lastIndexOf("</p>");
    if (close === -1 || rest.slice(close + 4).trim() !== "") break;
    const open = rest.lastIndexOf("<p", close);
    if (open === -1) break;
    if (!TRAILER_PART_RE.test(decode(plain(rest.slice(open, close + 4))).trim())) break;
    rest = rest.slice(0, open);
  }
  return rest;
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

function decode(s) {
  // Named entities are kept out of literal text here: the writer used for this
  // file decodes HTML entities, so the table is built from character codes.
  const NAMED = Object.fromEntries([
    ["lt", 60],
    ["gt", 62],
    ["amp", 38],
    ["quot", 34],
    ["apos", 39],
    ["nbsp", 160],
    ["hellip", 8230],
    ["mdash", 8212],
    ["ndash", 8211],
    ["lsquo", 8216],
    ["rsquo", 8217],
    ["ldquo", 8220],
    ["rdquo", 8221],
    ["bull", 8226],
    ["middot", 183],
    ["copy", 169],
    ["reg", 174],
    ["trade", 8482],
    ["infin", 8734],
    ["deg", 176],
    ["times", 215],
    ["divide", 247],
    ["minus", 8722],
    ["rupee", 8377],
    ["sect", 167],
    ["para", 182],
    ["dagger", 8224],
    ["prime", 8242],
    ["micro", 181],
    ["laquo", 171],
    ["raquo", 187],
    ["alpha", 945],
    ["beta", 946],
    ["gamma", 947],
    ["delta", 948],
    ["pi", 960],
    ["sigma", 963],
    ["omega", 969],
    ["sup1", 185],
    ["frac12", 189],
    ["euro", 8364],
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

// ── End-of-chapter MCQ parsing (theory chapters) ───────────────────────────
function parseChapterMcqs(body) {
  // Book typo (अध्याय 2 Q4, present in the DOCX itself): the stem carries its
  // options inline as "… को कहते हैं: (a) Axis (b) Atlas (c) D Sacrum" — a
  // mangled "(d)" label glued to the last option. Drop the stray "D" so the
  // question keeps its three real options (key: (b) Atlas — unaffected).
  body = body.replace("(c) D Sacrum", "(c) Sacrum");
  const head = body.match(MCQ_HEAD_RE);
  if (!head) return null;
  const start = head.index + head[0].length;
  const rest = body.slice(start);
  // The instruction line *mentions* "उत्तर कुंजी" too, so a plain search would
  // truncate every question. Split at the paragraph/heading that STARTS with
  // the key phrase (the real marker: <p><strong>उत्तर कुंजी (Answer Key)</strong></p>).
  const KEY_START = /^\s*(उत्तर\s*[-–—]?\s*कुंजी|Answer\s*Key)/i;
  let keyPos = -1;
  for (const m of rest.matchAll(/<(p|h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/gi)) {
    if (KEY_START.test(decode(plain(m[2])))) {
      keyPos = m.index;
      break;
    }
  }
  const qRegion = keyPos > -1 ? rest.slice(0, keyPos) : rest;
  const keyRegion = keyPos > -1 ? rest.slice(keyPos) : "";

  const paras = [...qRegion.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => m[1]);
  const questions = [];
  let cur = null;
  for (const p of paras) {
    const t = decode(plain(p));
    // Both styles occur: AHE book "Q1. …" and this book's bare "1. …".
    const qm = t.match(/^\s*(?:Q\s*)?(\d{1,3})\s*[.)]\s+(.*)$/i);
    if (qm) {
      if (cur) questions.push(cur);
      // Question + its options can share one paragraph — split them at the
      // first option marker (any count; a3-marker book typo is repaired later).
      const rest2 = qm[2];
      const marks = [...rest2.matchAll(/\(\s*([a-dA-D])\s*\)/g)];
      if (marks.length) {
        const firstOpt = marks[0].index;
        cur = { n: Number(qm[1]), text: rest2.slice(0, firstOpt).trim(), optsRaw: rest2.slice(firstOpt) };
      } else {
        cur = { n: Number(qm[1]), text: rest2.trim(), optsRaw: "" };
      }
      continue;
    }
    if (!cur) continue;
    if (/\(\s*[a-dA-D]\s*\)/.test(t)) cur.optsRaw += " " + t;
    else if (t && !/^निर्देश/i.test(t)) cur.optsRaw += " " + t; // wrapped option line
  }
  if (cur) questions.push(cur);

  const key = new Map();
  // VAN style: the key is an HTML <table> — header प्रश्न/उत्तर ×4, then rows
  // of "Qn | (letter)" cell pairs. Read it cell-by-cell.
  for (const row of keyRegion.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => decode(plain(c[1])));
    for (let i = 0; i + 1 < cells.length; i += 2) {
      const qm = cells[i].match(/^Q?\s*(\d{1,3})$/i);
      const am = cells[i + 1].match(/^\(([a-dA-D])\)$/);
      if (qm && am) key.set(Number(qm[1]), am[1].toLowerCase());
    }
  }
  // Text fallbacks (fill gaps only): "Q1. (b)" / "1. (b)" …
  for (const m of decode(plain(keyRegion)).matchAll(/Q?\s*(\d{1,3})\s*[.:\-–—]\s*\(([a-dA-D])\)/g)) {
    if (!key.has(Number(m[1]))) key.set(Number(m[1]), m[2].toLowerCase());
  }
  // …and "1-b; 2-b; 3-a; …"
  for (const m of decode(plain(keyRegion)).matchAll(/(\d{1,3})\s*[-–—]\s*([a-dA-D])\b/g)) {
    if (!key.has(Number(m[1]))) key.set(Number(m[1]), m[2].toLowerCase());
  }

  const out = [];
  const errors = [];
  const seen = new Set();
  for (const q of questions) {
    if (seen.has(q.n)) {
      errors.push(`Q${q.n}: duplicate question number (bare-number parse collision?)`);
      continue;
    }
    seen.add(q.n);
    const txt = q.optsRaw.replace(/\s+/g, " ").trim();
    const marks = [...txt.matchAll(/\(\s*([a-dA-D])\s*\)/g)];
    const labels = marks.map((m) => m[1].toLowerCase());
    // The repaired अध्याय 2 Q4 keeps only three options (source typo above).
    const okThree = marks.length === 3 && labels.join("") === "abc";
    if (marks.length !== 4 && !okThree) {
      errors.push(`Q${q.n}: ${marks.length} option markers in "${txt.slice(0, 90)}"`);
      continue;
    }
    if (labels.join("") !== "abcd" && !okThree) {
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
    const text = decode(q.text).replace(/\*\*/g, "").trim();
    out.push({
      n: q.n,
      question: text,
      options: opts,
      correctIndex,
      explanation: `सही उत्तर — (${letter}) ${opts[correctIndex]}`,
    });
  }
  if (key.size && out.length !== key.size) {
    errors.push(`parsed ${out.length} question(s) but key has ${key.size} entr(ies)`);
  }
  return { mcqs: out, keySize: key.size, errors };
}

// ── Build rows (no writes) ─────────────────────────────────────────────────
async function buildRows({ upload }) {
  console.log(`\n=== ${SUBJECT_CODE} | Introductory Veterinary Anatomy (AHDP I Year) ===`);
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

  for (let i = 0; i < h1s.length; i++) {
    const start = h1s[i].index + h1s[i][0].length;
    const end = i + 1 < h1s.length ? h1s[i + 1].index : html.length;
    const preStart = i === 0 ? 0 : h1s[i - 1].index + h1s[i - 1][0].length;
    const pre = html.slice(preStart, h1s[i].index);
    const rawTitle = plain(h1s[i][1]).replace(/\s+/g, " ").trim().slice(0, 150);
    const meta = planForDivider(pre, rawTitle);
    if (!meta) {
      skipped++;
      console.log(`  -- skip [no divider]: ${rawTitle.slice(0, 70)}`);
      continue;
    }
    // Drop the NEXT chapter's divider block (part header + "अध्याय N+1 | …")
    // that ends every segment — it was already consumed by planForDivider().
    const body = stripTrailer(html.slice(start, end));
    const tailTxt = decode(plain(body.slice(-500)));
    if (/\|\s*(Chapter|Appendix)\b/i.test(tailTxt)) {
      console.log(`  WARN ${title}: a divider block may remain at the end of the body`);
    }
    const title = meta.prefix + rawTitle; // "अध्याय N: …" / "परिशिष्ट X: …"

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

    // MCQs + answer key (अध्याय 1–17 only — practical/appendix MCQ text stays
    // in the content, same rule as the Animal Husbandry Extension book).
    let mcqs = [];
    if (meta.parseMcqs) {
      const parsed = parseChapterMcqs(body);
      if (!parsed) {
        console.log(`  WARN ${title}: no बहुविकल्पीय प्रश्न section found`);
      } else {
        mcqs = parsed.mcqs;
        if (parsed.errors.length) {
          for (const e of parsed.errors) mcqTotals.parseErrors.push(`Ch ${meta.no}: ${e}`);
        }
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
      tags: [
        "AHDP", SUBJECT_CODE,
        meta.kind === "THEORY" ? "theory" : "practical",
        // The practical book + appendices span/stand outside the two
        // semesters → no sem tag → render unlabelled (flat) in their group.
        ...(meta.sem ? [meta.sem === 1 ? "sem-1" : "sem-2"] : []),
        meta.tag,
      ],
      description: plain(sanitized[0].content).slice(0, 300),
      content,
      // contentOnly chapters carry their HTML in `content` (no <h2> at all) —
      // keeping them out of `sections` avoids rendering the same body twice.
      sections: sectionsOut.map((p, k) => ({ title: p.title, content: p.content, order: k })),
      mcqs,
      sem: meta.sem,
      no: meta.no,
      imgs,
      pending,
      tables: sanitized.reduce((s, p) => s + countTag(p.content, "table"), 0),
    });

    console.log(
      `  u${String(meta.unit).padStart(2)} [${meta.kind === "THEORY" ? "TH" : "PR"}] S${meta.sem ?? "-"} ` +
        `${title.slice(0, 58).padEnd(58)} sec=${String(sectionsOut.length).padStart(2)} ` +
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
    for (const e of mcqTotals.parseErrors.slice(0, 40)) console.log("  - " + e);
  }

  // Uniqueness checks: unit numbers repeat across theory/practical on purpose
  // (both UIs group by type first) — but must be unique *within* a type.
  for (const kind of ["THEORY", "PRACTICAL"]) {
    const units = rows.filter((r) => r.type === kind).map((r) => r.unitNumber);
    if (new Set(units).size !== units.length) throw new Error(`duplicate unitNumber inside ${kind}`);
  }
  const th = rows.filter((r) => r.type === "THEORY").length;
  const pr = rows.filter((r) => r.type === "PRACTICAL").length;
  if (th !== THEORY_TOTAL || pr !== PRACTICAL_TOTAL) {
    throw new Error(`plan mismatch: ${th} theory (want ${THEORY_TOTAL}) / ${pr} practical (want ${PRACTICAL_TOTAL})`);
  }
  if (rows.length !== EXPECTED_CHAPTERS) {
    throw new Error(`plan mismatch: ${rows.length} chapters (want ${EXPECTED_CHAPTERS})`);
  }
  if (skipped !== EXPECTED_H1 - EXPECTED_CHAPTERS) {
    throw new Error(`expected ${EXPECTED_H1 - EXPECTED_CHAPTERS} skipped front-matter segments, skipped ${skipped}`);
  }
  if (mcqTotals.chapters !== MCQ_CHAPTERS) {
    throw new Error(`expected MCQ sections in ${MCQ_CHAPTERS} chapters, found ${mcqTotals.chapters}`);
  }
  if (mcqTotals.questions < 100) {
    throw new Error(`only ${mcqTotals.questions} MCQs parsed across ${mcqTotals.chapters} chapters — answer-key format mismatch?`);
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
            meta: { script: "upload-ahdp-van.mjs", source: DOCX, replacedAt: new Date().toISOString() },
          })),
        });
      }
      if (oldTests.length) await tx.mockTest.deleteMany({ where: { id: { in: oldTests.map((t) => t.id) } } });

      const ids = [];
      const sectionRows = [];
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
            chapterId: ch.id,
            title: `${SUBJECT_CODE} ${r.tags.find((t) => /^ch-\d+$/.test(t)).toUpperCase().replace("CH-", "Ch-")}: ${r.title.replace(/^अध्याय \d+:\s*/, "")} - Mock Test (${r.mcqs.length} MCQs)`,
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
            description: `${m.chapterTitle} — अध्याय के अंत के बहुविकल्पीय प्रश्न (पुस्तक के उत्तर कुंजी के साथ)।`,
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

      return { ids, sections: rows.reduce((s, r) => s + r.sections.length, 0), mcqs: mcqRows.length, mocks: mockIds.length };
    },
    { timeout: 600000, maxWait: 60000 }
  );
  return created;
}

async function verify(prisma, want) {
  const chapters = await prisma.chapter.findMany({
    where: { subjectId: SUBJECT_ID },
    orderBy: { unitNumber: "asc" },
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
  for (const c of chapters.slice(0, 60)) {
    console.log(
      `  u${String(c.unitNumber).padStart(2)} ${c.type === "PRACTICAL" ? "PR" : "TH"} ` +
        `${(c.tags.find((t) => /^sem-/.test(t)) ?? "").padEnd(6)} ` +
        `${c.title.slice(0, 56).padEnd(56)} sec=${String(c._count.sections).padStart(2)} mcq=${String(c._count.mcqs).padStart(3)} ${c.id}`
    );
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
    if (subj.programmeId !== AHDP_PROGRAMME_ID) throw new Error("subject belongs to another programme");
    if (subj.code !== SUBJECT_CODE) console.log(`  note: DB code is "${subj.code}", config says "${SUBJECT_CODE}"`);

    const created = await writeSubject(prisma, rows);
    console.log(`  inserted ${created.ids.length} chapters + ${created.sections} sections + ${created.mcqs} ChapterMcqs + ${created.mocks} mock tests`);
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
