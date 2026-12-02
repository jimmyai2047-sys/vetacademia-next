import "dotenv/config";
import mammoth from "mammoth";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Upload the B.V.Sc & A.H. "Book of Veterinary Anatomy" (Final Edition) into
// the site — the same pipeline used for the AHDP books (upload-ahdp-*).
//
//   Book  : 70 numbered chapters (h1 #5..#74 of 76 h1s; h1 0..4 are front
//           matter — Preface/Verification/How to Use/Syllabus/Contents — and
//           h1 #75 is the Master Reference List; both are skipped).
//   Rows  : one Chapter row per book chapter (unitNumber 1..70, type THEORY,
//           tags ["BVSC","BVSC-VAN-101","theory","ch-NN"]) split on <h2> into
//           ChapterSection "lectures" (N.1 Introduction … N.x Suggested
//           Readings — the book's own numbering).
//   MCQs  : each chapter's "Multiple Choice Questions" section (questions +
//           "Answer key: 1–(c) 2–(a) …") becomes
//             (a) ChapterMcq rows → /reader/[id]/practice, and
//             (b) one MockTest + Question rows per chapter → the "Chapter
//                 Mock Test" card shown at the end of that chapter in the
//                 reader (matched via the ch-NN tag / "Ch-NN" title).
//   Images: embedded figures are re-encoded to WebP (q85, max 1600px) and go
//           straight to R2 (media.vetacademia.in) with immutable cache
//           headers — never through the Next.js server.
//
// Usage:
//   node scripts/upload-bvsc-anatomy-book.mjs                 # DRY RUN (default)
//   node scripts/upload-bvsc-anatomy-book.mjs --write         # insert into the DB
//   node scripts/upload-bvsc-anatomy-book.mjs --write --force # replace + snapshot
//
// Safety: without --write nothing is written (no DB, no R2). Without --force a
// subject that already holds real chapters aborts instead of being replaced;
// every replaced chapter is snapshotted to ChapterRevision (reason "replace").
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = "cmsqtqyqu003zwwk5onvlgmlz"; // B.V.Sc & A.H. | Veterinary Anatomy
const SUBJECT_CODE = "BVSC-VAN-101";
const PROGRAMME_ID = "cmsqtq5k00001wwk5lrs3dpz5"; // B.V.Sc & A.H.
const DOCX =
  "D:/Preparation for Competitive Examinations/Books/B.V.Sc & A.H/Veterinary Anatomy/Veterinary_Anatomy_Final_Edition.docx";

const WRITE = process.argv.includes("--write");
const DRY_RUN = !WRITE;
const FORCE = process.argv.includes("--force");
const SAMPLE = process.argv.includes("--sample");

const EXPECTED_H1 = 76; // 5 front matter + 70 chapters + Master Reference List
const FIRST_CHAPTER_H1 = 5; // h1 index of "Introduction to Veterinary Anatomy…"
const CHAPTER_COUNT = 70;
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";

// ── Image pipeline ─────────────────────────────────────────────────────────
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const H2_RE = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
const MCQ_HEAD_RE = /<h2[^>]*>([\s\S]*?Multiple Choice Questions[\s\S]*?)<\/h2>/i;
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
      const key = `chapters/bvsc-anatomy/${sha}.${ext}`;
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
// Book format (per chapter, its own <h2> "N.x Multiple Choice Questions"):
//   <p>1.  Question text?</p>
//   <p>(a) Opt one	(b) Opt two	(c) Opt three	(d) Opt four</p>   (may wrap
//   across two <p>s — (a)(b) then (c)(d) — options separated by tabs)
//   …
//   <p><strong>Answer key:</strong> 1–(c)   2–(a)   3–(d) …</p>
function parseChapterMcqs(body) {
  const head = body.match(MCQ_HEAD_RE);
  if (!head) return null;
  const start = head.index + head[0].length;
  const rest = body.slice(start);
  const end = rest.search(/<h2/i);
  const region = end === -1 ? rest : rest.slice(0, end);

  const paras = [...region.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => plain(m[1]).replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const key = new Map();
  const questions = [];
  let cur = null;
  const closeCur = () => {
    if (cur) questions.push(cur);
    cur = null;
  };

  for (const t of paras) {
    // The answer key ends the section: "Answer key: 1–(c) 2–(a) …".
    const keyAt = t.search(/answer\s*key/i);
    if (keyAt > -1) {
      const before = t.slice(0, keyAt).trim();
      if (before && cur) cur.optsRaw += " " + before; // options sharing the line
      for (const m of t.slice(keyAt).matchAll(/(\d{1,3})\s*[.:\-–—−]\s*\(([a-dA-D])\)/g)) {
        key.set(Number(m[1]), m[2].toLowerCase());
      }
      break;
    }
    // A numbered paragraph always starts a NEW question — closing the previous
    // one here keeps each question's wrapped option lines bound to it.
    const qm = t.match(/^(\d{1,3})[.)]\s+(.*)$/);
    if (qm) {
      closeCur();
      const firstOpt = qm[2].search(/\(\s*a\s*\)/i);
      if (firstOpt > -1) {
        // Rare layout: options begin in the same paragraph as the question.
        cur = { n: Number(qm[1]), text: qm[2].slice(0, firstOpt).trim(), optsRaw: qm[2].slice(firstOpt) };
      } else {
        cur = { n: Number(qm[1]), text: qm[2].trim(), optsRaw: "" };
      }
      continue;
    }
    if (!cur) continue;
    if (cur.optsRaw || /\(\s*[a-dA-D]\s*\)/.test(t)) {
      cur.optsRaw += " " + t; // option line (possibly wrapped across two <p>s)
    } else {
      cur.text += " " + t; // question text continuation
    }
  }
  closeCur();

  const out = [];
  const errors = [];
  for (const q of questions) {
    const txt = q.optsRaw.replace(/\s+/g, " ").trim();
    // Prefer a clean lowercase a–d marker sequence: option text sometimes
    // contains literal parentheses like "Parafollicular (C) cells", which the
    // case-insensitive scan would miscount as a fifth marker.
    let marks = [...txt.matchAll(/\(\s*([a-d])\s*\)/g)];
    if (!(marks.length === 4 && marks.map((m) => m[1]).join("") === "abcd")) {
      marks = [...txt.matchAll(/\(\s*([a-dA-D])\s*\)/g)];
    }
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
      question: q.text.replace(/\s+/g, " ").trim(),
      options: opts,
      correctIndex,
      explanation: `Correct answer — (${letter}) ${opts[correctIndex]}`,
    });
  }
  return { mcqs: out, keySize: key.size, errors };
}

// ── Build rows (no writes) ─────────────────────────────────────────────────
async function buildRows({ upload }) {
  console.log(`\n=== ${SUBJECT_CODE} | Veterinary Anatomy (B.V.Sc & A.H. I Year) ===`);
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
  const author = /Baindha/i.test(html.slice(0, 4000000)) ? "Dr. Ashok Baindha" : null;

  const rows = [];
  const mcqTotals = { chapters: 0, questions: 0, parseErrors: [] };
  let totalUploaded = 0;
  let totalPending = 0;
  let totalSections = 0;
  let totalHtml = 0;

  for (let k = 0; k < CHAPTER_COUNT; k++) {
    const i = FIRST_CHAPTER_H1 + k;
    const unit = k + 1;
    const start = h1s[i].index + h1s[i][0].length;
    const end = i + 1 < h1s.length ? h1s[i + 1].index : html.length;
    const rawTitle = plain(h1s[i][1]).replace(/\s+/g, " ").trim().slice(0, 150);
    const body = html.slice(start, end);
    const title = rawTitle;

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
      console.log(`  WARN u${unit} ${title}: no "Multiple Choice Questions" section found`);
      mcqTotals.parseErrors.push(`Ch ${unit}: no MCQ section`);
    } else {
      mcqs = parsed.mcqs;
      for (const e of parsed.errors) mcqTotals.parseErrors.push(`Ch ${unit} ${e}`);
      if (mcqs.length === 0) mcqTotals.parseErrors.push(`Ch ${unit}: 0 MCQs parsed (key had ${parsed.keySize})`);
      mcqTotals.chapters++;
      mcqTotals.questions += mcqs.length;
      if (mcqs.length !== 20) mcqTotals.parseErrors.push(`Ch ${unit}: ${mcqs.length} MCQs (book promises 20)`);
      if (SAMPLE && [1, 35, 60].includes(unit)) {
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
      title,
      unitNumber: unit,
      type: "THEORY",
      tags: ["BVSC", SUBJECT_CODE, "theory", `ch-${pad2(unit)}`],
      description: plain(sanitized[0].content).slice(0, 300),
      author,
      content,
      sections: sectionsOut.map((p, k2) => ({ title: p.title, content: p.content, order: k2 })),
      mcqs,
      no: unit,
      imgs,
      pending,
      tables: sanitized.reduce((s, p) => s + countTag(p.content, "table"), 0),
    });

    console.log(
      `  u${String(unit).padStart(2)} ${title.slice(0, 58).padEnd(58)} ` +
        `sec=${String(sectionsOut.length).padStart(2)} html=${String(totalLen).padStart(7)} ` +
        `tbl=${String(rows[rows.length - 1].tables).padStart(3)} ` +
        `img=${upload ? imgs : pending} mcq=${mcqs.length}`
    );
  }

  console.log(
    `\ntotals: ${rows.length} chapters, ${totalSections} sections, ` +
      `html=${totalHtml} chars, images uploaded=${totalUploaded} pending=${totalPending}, ` +
      `MCQs=${mcqTotals.questions} across ${mcqTotals.chapters} chapters`
  );
  if (mcqTotals.parseErrors.length) {
    console.log(`\nMCQ parse problems (${mcqTotals.parseErrors.length}):`);
    for (const e of mcqTotals.parseErrors.slice(0, 60)) console.log("  - " + e);
  }

  // Uniqueness: one theory chapter per unit number.
  const units = rows.map((r) => r.unitNumber);
  if (new Set(units).size !== units.length) throw new Error("duplicate unitNumber");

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
  for (const c of existing) {
    if (c._count.mcqs > 0) {
      console.log(`  WARN existing chapter "${c.title}" has ${c._count.mcqs} ChapterMcqs — they cascade-delete with it.`);
    }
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
            meta: { script: "upload-bvsc-anatomy-book.mjs", source: DOCX, replacedAt: new Date().toISOString() },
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
          mockRows.push({
            chapterTitle: r.title,
            title: `${SUBJECT_CODE} Ch-${pad2(r.no)}: ${r.title} - Mock Test (${r.mcqs.length} MCQs)`,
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
            description: `${m.chapterTitle} — End-of-chapter multiple choice questions from the Book of Veterinary Anatomy (with answer key).`,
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
  for (const c of chapters.slice(0, 12)) {
    const chTag = (c.tags ?? []).find((t) => /^ch-\d+$/.test(t)) ?? "";
    console.log(
      `  u${String(c.unitNumber).padStart(2)} ${chTag.padEnd(6)} ${c.title.slice(0, 56).padEnd(56)} ` +
        `sec=${String(c._count.sections).padStart(2)} mcq=${String(c._count.mcqs).padStart(3)} ${c.id}`
    );
  }
  if (chapters.length > 12) console.log(`  ... ${chapters.length - 12} more`);

  const broken = chapters.filter((c) => c._count.sections === 0 && c._count.mcqs === 0);
  const noMock = chapters.filter((c) => {
    const tag = (c.tags ?? []).map((t) => t.match(/^ch-(\d+)$/)).find(Boolean);
    if (!tag) return true;
    const want = `Ch-${pad2(Number(tag[1]))}:`;
    return !mocks.some((m) => m.title.includes(want));
  });
  const gotMockQs = mocks.reduce((s, m) => s + m._count.questions, 0);
  const gotMcqs = chapters.reduce((s, c) => s + c._count.mcqs, 0);
  console.log(
    `  chapters=${chapters.length}/${want.chapters} sections=${chapters.reduce((s, c) => s + c._count.sections, 0)}/${want.sections} ` +
      `mcqs=${gotMcqs}/${want.mcqs} mocks=${mocks.length}/${want.mocks} mockQuestions=${gotMockQs}/${want.mcqs}`
  );
  if (broken.length) console.log(`  WARN ${broken.length} chapter(s) with no sections and no MCQs`);
  if (noMock.length) console.log(`  WARN ${noMock.length} chapter(s) without a matching mock test: ${noMock.map((c) => c.title.slice(0, 30)).join(" | ")}`);
  if (
    chapters.length !== want.chapters ||
    gotMcqs !== want.mcqs ||
    mocks.length !== want.mocks ||
    gotMockQs !== want.mcqs ||
    broken.length ||
    noMock.length
  ) {
    throw new Error("VERIFY FAILED — counts differ from the plan above");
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
