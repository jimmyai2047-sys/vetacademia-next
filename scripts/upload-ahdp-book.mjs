import "dotenv/config";
import mammoth from "mammoth";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { put } from "@vercel/blob";
import { randomUUID } from "crypto";
import sanitizeHtml from "sanitize-html";

// Upload an AHDP final book (one .docx per subject) into the site as readable
// chapters: split the book on <h1>, each book chapter becomes one Chapter row
// (unique unitNumber so subject-page + sidebar ordering is deterministic),
// each <h2> inside becomes a ChapterSection ("lecture"). Inline base64 figures
// are uploaded to Vercel Blob (private, sharp->webp) like scripts/upload-vmc*.
//
// Usage:
//   node scripts/upload-ahdp-book.mjs --subject AHDP-VSU-201 --dry-run
//   node scripts/upload-ahdp-book.mjs --subject AHDP-VSU-201          # insert
//   node scripts/upload-ahdp-book.mjs --subject AHDP-VSU-201 --force   # replace real content too
//   node scripts/upload-ahdp-book.mjs --all --dry-run
//
// Safety: without --force, subjects that already have real content (sections,
// MCQs or >2000 chars) abort instead of being replaced. Every replaced chapter
// is snapshotted to ChapterRevision (reason "replace") first.

const AHDP_PROGRAMME_ID = "cmsqtq5c90000wwk5zf459l7m";
const SRC = "D:/Preparation for Competitive Examinations/Academic Programmes/Diploma/A.H.D.P";

const SUBJECTS = [
  {
    code: "AHDP-VSU-201",
    subjectId: "cmsqtqtet0039wwk58ocuuhv2",
    docx: `${SRC}/Minor Veterinary Surgery/Final Book/AHDP_Minor_Veterinary_Surgery_Book.docx`,
    expectedH1: 19, // preface + chapters 1..18
    practicalChapters: [17], // Practical Manual (Semester I and II)
    skipTitles: [],
  },
  {
    code: "AHDP-VAN-101",
    subjectId: "cmsqtq66d0004wwk5lkehpux8",
    docx: `${SRC}/Introductory Veterinary Anatomy/AHDP_Book/AHDP_Introductory_Veterinary_Anatomy.docx`,
    expectedH1: null, // set after probe
    practicalChapters: [],
    skipTitles: [],
  },
  {
    code: "AHDP-VPH-101",
    subjectId: "cmsqtq99x000jwwk51tnfs88r",
    docx: `${SRC}/Introductory Veterinary Physiology and Biochemistry/Introductory Veterinary Physiology and Biochemistry Book/Final_Book/Introductory_Veterinary_Physiology_Biochemistry_AHDP_Complete_Book.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
  },
  {
    code: "AHDP-VAM-101",
    subjectId: "cmsqtqddt0013wwk52y6r1e9r",
    docx: `${SRC}/Introductory Animal Management/Final_Book/AHDP_Introductory_Animal_Management_FINAL_Book.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
  },
  {
    code: "AHDP-AHE-101",
    subjectId: "cmsqtqg23001gwwk55wd4sqdc",
    docx: `${SRC}/Animal Husbandry Extension/Final Book/AHDP_Extension_Complete_Book.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
    // NOTE: this subject already has one real chapter (6 sections, 40 MCQs).
    // Importing it therefore requires --force and a separate review of what
    // happens to that chapter (it is snapshotted to ChapterRevision first).
  },
  {
    code: "AHDP-ABG-101",
    subjectId: "cmsqtqiq5001twwk52n8iwbdt",
    docx: `${SRC}/Introductory Animal Genetics/Introductory Animal Genetics Book/Final/Introductory_Animal_Genetics_AHDP_Hindi_Final.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
  },
  {
    code: "AHDP-VPH-201",
    subjectId: "cmsqtqle60026wwk5mf2x5bim",
    docx: `${SRC}/Introductory Veterinary Pharmacology/AHDP_Book/AHDP_Introductory_Veterinary_Pharmacology_FINAL.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
  },
  {
    code: "AHDP-VME-201",
    subjectId: "cmsqtqo2a002jwwk5i9arempm",
    docx: `${SRC}/Introductory Veterinary Clinical Medicine/Introductory Veterinary Clinical Medicine Book/FINAL_2026-11-17/AHDP_Introductory_Veterinary_Clinical_Medicine_2026-11-17.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
  },
  {
    code: "AHDP-VAN-201",
    subjectId: "cmsqtqqqk002wwwk5qsxjrzom",
    docx: `${SRC}/Introductory Animal Nutrition/Introductory Animal Nutrition Book/output/Introductory_Animal_Nutrition_AHDP_Complete_Book.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
  },
  {
    code: "AHDP-VRE-201",
    subjectId: "cmsqtqw2n003mwwk5ed5k9a1u",
    docx: `${SRC}/Introductory Animal Reproduction/Final Book/Introductory_Animal_Reproduction_AHDP_Complete_Book.docx`,
    expectedH1: null,
    practicalChapters: [],
    skipTitles: [],
  },
];

const DRY_RUN = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");
const ALL = process.argv.includes("--all");
const subjectArgs = [];
for (let i = 0; i < process.argv.length; i++) {
  if (process.argv[i] === "--subject") subjectArgs.push(process.argv[i + 1]);
}

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const H2_RE = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
// Chapter heading markers across the AHDP books: English "Chapter 12: ...",
// Hindi "अध्याय 12: ..." (Physiology/Genetics/etc. are bilingual).
const CHAPTER_RE = /^(?:Chapter|अध्याय|पाठ)\s*(\d+)/i;
const ARTIFACTS = ["HYPERLINK", "mso-", "MERGEFORMAT", "PAGEREF"];

// Same allow-list as src/lib/content.ts (sanitizeChapterContent) so stored HTML
// survives the reader's second sanitize pass unchanged.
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
        if (attribs.src && /^data:image\/svg/i.test(attribs.src.trim())) {
          delete attribs.src;
        }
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

// Section content starts below the section's own <h2> (the reader renders the
// section title as its <h1>), so re-level the remaining headings:
// h5/h6 -> h4, stray h1 -> h2, h3 -> h2, then h4 -> h3 (last, so freshly
// promoted headings are not double-promoted).
function fixHeadings(html) {
  return html
    .replace(/<\/?h[56]\b/gi, (m) => m.replace(/h[56]/, "h4"))
    .replace(/<\/?h1\b/gi, (m) => m.replace("h1", "h2"))
    .replace(/<\/?h3\b/gi, (m) => m.replace("h3", "h2"))
    .replace(/<\/?h4\b/gi, (m) => m.replace("h4", "h3"));
}

const imgCache = new Map(); // dataUrl -> blob url (dedupes across sections)

async function uploadImages(html, { upload }) {
  if (!html || !/data:image\//.test(html)) return { html, uploaded: 0, pending: 0 };
  const matches = [...html.matchAll(INLINE_IMG_RE)];
  const unique = new Map();
  for (const m of matches) if (!unique.has(m[1])) unique.set(m[1], { dataUrl: m[1], mime: m[2], b64: m[3] });
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!upload || !token) return { html, uploaded: 0, pending: unique.size };

  let uploaded = 0;
  for (const u of unique.values()) {
    if (imgCache.has(u.dataUrl)) continue;
    try {
      let buffer = Buffer.from(u.b64, "base64");
      let ext = (u.mime.split("/")[1] || "png").replace("+xml", "");
      if (ext === "jpeg") ext = "jpg";
      if (ext !== "svg") {
        try {
          const sharp = (await import("sharp")).default;
          const meta = await sharp(buffer).metadata();
          const isLarge = buffer.length > 50 * 1024 || (meta.width && meta.width > 1200);
          buffer = isLarge
            ? await sharp(buffer).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer()
            : await sharp(buffer).webp({ quality: 72 }).toBuffer();
          ext = "webp";
        } catch {
          /* keep original bytes */
        }
      }
      const blob = await put(`chapters/${randomUUID()}.${ext}`, buffer, {
        access: "private",
        token,
        addRandomSuffix: false,
        multipart: true,
      });
      imgCache.set(u.dataUrl, blob.url);
      uploaded++;
    } catch (e) {
      console.error("   image upload failed:", e.message);
    }
  }
  let out = html;
  for (const [dataUrl, blobUrl] of imgCache) {
    if (out.includes(dataUrl)) out = out.split(dataUrl).join(blobUrl);
  }
  return { html: out, uploaded, pending: unique.size };
}

// Split one book chapter body into <h2> sections. Returns [] when the body has
// no <h2> (caller falls back to single-content mode).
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
    if (i === 0 && plain(pre).length > 100) {
      sections.push({ title: "Introduction", content: pre });
    } else if (i === 0 && pre) {
      content = pre + content; // tiny lead-in, keep with first section
    }
    sections.push({ title, content });
  }
  return sections;
}

async function buildRows(cfg, { upload }) {
  console.log(`\n=== ${cfg.code} ===`);
  console.log("source:", cfg.docx);
  const buffer = readFileSync(cfg.docx);
  console.log(`read ${(buffer.length / 1024 / 1024).toFixed(1)} MB, converting with mammoth...`);
  const t0 = Date.now();
  const { value: html } = await mammoth.convertToHtml({ buffer }, { convertImage: mammoth.images.dataUri });
  console.log(`converted in ${((Date.now() - t0) / 1000).toFixed(1)}s | html=${html.length} chars | imgs=${(html.match(/<img/gi) || []).length} | tables=${(html.match(/<table/gi) || []).length}`);

  // Split on h1 headings.
  const h1s = [...html.matchAll(H1_RE)];
  if (cfg.expectedH1 && h1s.length !== cfg.expectedH1) {
    throw new Error(`expected ${cfg.expectedH1} <h1> headings, found ${h1s.length} — wrong source file?`);
  }
  const skipRe = cfg.skipTitles.length ? new RegExp(`^(?:${cfg.skipTitles.join("|")})$`, "i") : null;

  // Raw segments in document order.
  const segments = [];
  for (let i = 0; i < h1s.length; i++) {
    const start = h1s[i].index + h1s[i][0].length;
    const end = i + 1 < h1s.length ? h1s[i + 1].index : html.length;
    const title = plain(h1s[i][1]).slice(0, 200);
    segments.push({ title, body: html.slice(start, end) });
  }

  // Front matter (preface, guide to the book, syllabus map, ...) is NOT
  // uploaded: the first chapter of the book (e.g. "Introduction to Surgery")
  // must be Chapter 1 / unit 1. Everything before the first "Chapter N" h1 is
  // skipped; titles matching skipTitles are skipped too.
  const chapters = [];
  let firstChapterIdx = segments.findIndex((s) => CHAPTER_RE.test(s.title));
  const unnumberedBook = firstChapterIdx < 0;
  if (unnumberedBook) {
    // No "Chapter N"/"अध्याय N" headings anywhere (e.g. the Extension book):
    // every h1 IS a chapter title, numbered sequentially in document order.
    // Content before the first h1 (preface/contents) is dropped with it.
    firstChapterIdx = 0;
    console.log(`  note: no numbered chapter headings — treating all ${segments.length} h1s as chapters in document order`);
  }
  if (!unnumberedBook) {
    for (let i = 0; i < firstChapterIdx; i++) {
      console.log(`  SKIP (front matter, before Chapter 1): ${segments[i].title}`);
    }
  }
  let fallbackSeq = 0;
  const usedUnits = new Set();
  for (let i = firstChapterIdx; i < segments.length; i++) {
    const seg = segments[i];
    if (skipRe && skipRe.test(seg.title)) {
      console.log(`  SKIP (skipTitles): ${seg.title}`);
      continue;
    }
    const m = unnumberedBook ? null : seg.title.match(CHAPTER_RE);
    let unit;
    if (m) {
      unit = parseInt(m[1], 10);
      if (usedUnits.has(unit)) {
        // Numbering restarted (e.g. Semester II begins at अध्याय/Chapter 1
        // again): keep document order by assigning the next free unit.
        fallbackSeq = Math.max(fallbackSeq, unit);
        while (usedUnits.has(fallbackSeq)) fallbackSeq++;
        console.log(`  WARN chapter number ${unit} reused ("${seg.title}") -> unit ${fallbackSeq}`);
        unit = fallbackSeq;
      }
      fallbackSeq = Math.max(fallbackSeq, unit);
    } else if (!unnumberedBook && /^(?:सत्र|भाग|परिशिष्ट|semester\b|part\b|section\b|unit\b|appendix\b)/i.test(seg.title) && !/^(?:अध्याय|chapter)/i.test(seg.title)) {
      // Structural divider/appendix heading (e.g. "सत्र II (Semester II)",
      // "भाग II"), not a numbered chapter — drop it so it cannot steal a
      // unit number. Appendix *content* is kept when it is substantial: only
      // headings that are pure dividers (tiny bodies) are dropped.
      const isDivider = seg.body.replace(/<[^>]+>/g, "").trim().length < 400;
      if (isDivider) {
        console.log(`  SKIP (divider heading): ${seg.title}`);
        continue;
      }
      unit = ++fallbackSeq;
      console.log(`  WARN appendix with content: "${seg.title}" -> unit ${unit}`);
    } else {
      unit = ++fallbackSeq; // non-chapter h1 after chapters started (e.g. Index)
      if (!unnumberedBook) console.log(`  WARN non-chapter h1 after chapters: "${seg.title}" -> unit ${unit}`);
    }
    if (usedUnits.has(unit)) throw new Error(`duplicate chapter number ${unit} ("${seg.title}") — unitNumber must be unique`);
    usedUnits.add(unit);
    // Bare "अध्याय 1" / "Chapter 1" headings carry the real chapter name in
    // the first paragraph of the body — promote it into the title so the
    // sidebar/reader don't show a number only.
    let title = seg.title;
    if (/^(?:अध्याय|chapter)\s*\d+\s*[:.)—-]?\s*$/i.test(title)) {
      const firstP = [...seg.body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
        .map((x) => plain(x[1]))
        .find((t) => t.length >= 4 && t.length <= 160);
      if (firstP) title = `${title}: ${firstP}`.slice(0, 200);
    }
    chapters.push({
      title,
      unitNumber: unit,
      type: cfg.practicalChapters.includes(unit) ? "PRACTICAL" : null,
      body: seg.body,
    });
  }

  console.log(`\n${chapters.length} chapters:`);
  const rows = [];
  let totalUploaded = 0;
  let totalPending = 0;
  let totalSections = 0;

  for (const ch of chapters) {
    const sections = splitSections(ch.body);
    const processed = [];
    let imgs = 0;
    let pending = 0;

    if (sections.length === 0) {
      // No <h2>: single-content chapter (legacy reader view).
      const r = await uploadImages(fixHeadings(ch.body), { upload });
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
    if (bad.length) throw new Error(`${ch.title}: <h5>/<h6> survived sanitizing in ${bad.length} section(s)`);
    const empties = sanitized.filter((p) => plain(p.content).length < 40);
    if (empties.length && !(empties.length === 1 && empties[0].title === "Introduction")) {
      console.log(`  WARN ${ch.title}: ${empties.length} near-empty section(s): ${empties.map((e) => JSON.stringify(e.title)).join(", ")}`);
    }
    const art = ARTIFACTS.filter((a) => sanitized.some((p) => p.content.includes(a)));
    if (art.length) console.log(`  WARN ${ch.title}: artifacts left: ${art.join(", ")}`);

    const totalLen = sanitized.reduce((s, p) => s + p.content.length, 0);
    const tbl = sanitized.reduce((s, p) => s + countTag(p.content, "table"), 0);
    const desc = plain(sanitized[0].content).slice(0, 300);

    if (sanitized.length === 1 && sanitized[0].contentOnly) {
      rows.push({
        title: ch.title, unitNumber: ch.unitNumber, type: ch.type,
        content: sanitized[0].content, description: desc, sections: [],
        imgs, pending, tables: tbl,
      });
    } else {
      rows.push({
        title: ch.title, unitNumber: ch.unitNumber, type: ch.type,
        content: "", description: desc,
        sections: sanitized.map((p, i) => ({ title: p.title, content: p.content, order: i })),
        imgs, pending, tables: tbl,
      });
    }

    totalUploaded += imgs;
    totalPending += pending;
    totalSections += rows[rows.length - 1].sections.length;
    const r = rows[rows.length - 1];
    console.log(
      `  u${String(r.unitNumber).padStart(2)} ${r.title.slice(0, 62).padEnd(62)} ` +
        `sec=${String(r.sections.length).padStart(2)} html=${String(totalLen).padStart(7)} ` +
        `tbl=${String(r.tables).padStart(2)} img=${DRY_RUN ? r.pending : r.imgs}` +
        (r.type ? ` [${r.type}]` : "")
    );
  }

  const dupTitles = rows.map((r) => r.title).filter((t, i, a) => a.indexOf(t) !== i);
  if (dupTitles.length) console.log(`  WARN duplicate chapter titles: ${dupTitles.join(" | ")}`);

  console.log(
    `\ntotals: ${rows.length} chapters, ${totalSections} sections, ` +
      `images uploaded=${totalUploaded} pending=${totalPending}, ` +
      `html=${rows.reduce((s, r) => s + r.sections.reduce((x, y) => x + y.content.length, r.content.length), 0)} chars`
  );
  return rows;
}

async function writeSubject(prisma, cfg, rows) {
  const existing = await prisma.chapter.findMany({
    where: { subjectId: cfg.subjectId },
    include: { _count: { select: { sections: true, mcqs: true } } },
  });
  const real = existing.filter((c) => c._count.sections > 0 || c._count.mcqs > 0 || c.content.length > 2000);
  if (real.length && !FORCE) {
    throw new Error(
      `${cfg.code}: ${existing.length} existing chapter(s) include ${real.length} with real content ` +
        `(e.g. "${real[0].title}", ${real[0]._count.sections} sections, ${real[0]._count.mcqs} MCQs). ` +
        `Re-run with --force to replace them (snapshotted to ChapterRevision first).`
    );
  }

  // MCQs cascade-delete with their chapter, so re-point them at the new
  // chapter that takes over the same unitNumber (keyed before the delete).
  const mcqMoves = [];
  for (const c of existing) {
    if (c._count.mcqs > 0) {
      const target = rows.find((r) => r.unitNumber === c.unitNumber);
      mcqMoves.push({ from: c.id, to: target ? c.unitNumber : null, count: c._count.mcqs, title: c.title });
    }
  }

  const created = await prisma.$transaction(
    async (tx) => {
      // 1. Snapshot old chapters (chapterRevision keeps the text even after
      //    the source chapter is deleted — chapterId goes NULL by design).
      if (existing.length) {
        await tx.chapterRevision.createMany({
          data: existing.map((c) => ({
            chapterId: c.id,
            subjectId: cfg.subjectId,
            title: c.title,
            content: c.content,
            unitNumber: c.unitNumber,
            reason: "replace",
            meta: { script: "upload-ahdp-book.mjs", source: cfg.docx, replacedAt: new Date().toISOString() },
          })),
        });
      }
      // 2. Insert new chapters + sections first.
      const ids = [];
      for (const r of rows) {
        const ch = await tx.chapter.create({
          data: {
            subjectId: cfg.subjectId,
            title: r.title,
            content: r.content,
            unitNumber: r.unitNumber,
            type: r.type,
            status: "PUBLISHED",
            isDemo: false,
            description: r.description,
            tags: ["AHDP", cfg.code],
          },
        });
        ids.push(ch.id);
      }
      const allSections = [];
      rows.forEach((r, i) => {
        for (const s of r.sections) allSections.push({ chapterId: ids[i], title: s.title, content: s.content, order: s.order });
      });
      if (allSections.length) await tx.chapterSection.createMany({ data: allSections });
      // 3. Re-point preserved MCQs at the successor chapter BEFORE the old
      //    chapters are deleted (ChapterMcq cascades on chapter delete).
      for (const move of mcqMoves) {
        if (move.to == null) {
          console.log(`  WARN ${move.count} MCQs of "${move.title}" have no successor unit — left on old chapter, which is deleted (content still in ChapterRevision)`);
          continue;
        }
        const idx = rows.findIndex((r) => r.unitNumber === move.to);
        await tx.chapterMcq.updateMany({
          where: { chapterId: move.from },
          data: { chapterId: ids[idx] },
        });
        console.log(`  carried ${move.count} MCQs: "${move.title}" -> u${move.to} ${rows[idx].title.slice(0, 50)}`);
      }
      // 4. Delete old chapters (revisions already snapshotted; MCQs moved).
      if (existing.length) {
        await tx.chapter.deleteMany({ where: { id: { in: existing.map((c) => c.id) } } });
        console.log(`  deleted ${existing.length} old chapter(s) (snapshot in ChapterRevision)`);
      }
      return { ids, sections: allSections.length };
    },
    { timeout: 300000, maxWait: 60000 }
  );
  return created;
}

async function verify(prisma, cfg) {
  const chapters = await prisma.chapter.findMany({
    where: { subjectId: cfg.subjectId },
    orderBy: { unitNumber: "asc" },
    select: {
      id: true, title: true, unitNumber: true, type: true, content: true,
      _count: { select: { sections: true } },
    },
  });
  const sidebar = await prisma.chapter.findMany({
    where: { subjectId: cfg.subjectId },
    orderBy: [{ unitNumber: "asc" }, { title: "asc" }],
    select: { unitNumber: true },
  });
  const units = chapters.map((c) => c.unitNumber);
  const uniqueUnits = new Set(units).size === units.length;
  console.log(`\nVERIFY ${cfg.code}: ${chapters.length} chapters, ${chapters.reduce((s, c) => s + c._count.sections, 0)} sections`);
  console.log(`  unique unitNumbers (deterministic order): ${uniqueUnits ? "YES" : "NO !!!"}`);
  for (const c of chapters.slice(0, 25)) {
    console.log(`  u${String(c.unitNumber).padStart(2)} ${c.title.slice(0, 64)} sec=${c._count.sections} content=${c.content.length}${c.type ? ` [${c.type}]` : ""} ${c.id}`);
  }
  if (chapters.length > 25) console.log(`  ... ${chapters.length - 25} more`);
  const broken = chapters.filter((c) => c._count.sections === 0 && c.content.length < 500);
  if (broken.length) console.log(`  WARN ${broken.length} chapter(s) look too short: ${broken.map((b) => b.title).join(", ")}`);
  return chapters;
}

async function main() {
  let configs = SUBJECTS;
  if (subjectArgs.length) {
    configs = subjectArgs.map((code) => {
      const c = SUBJECTS.find((s) => s.code === code || s.subjectId === code);
      if (!c) throw new Error(`unknown subject ${code} (known: ${SUBJECTS.map((s) => s.code).join(", ")})`);
      return c;
    });
  } else if (!ALL) {
    console.log("usage: node scripts/upload-ahdp-book.mjs --subject <CODE> [--dry-run] [--force]  |  --all --dry-run");
    console.log(`known: ${SUBJECTS.map((s) => s.code).join(", ")}`);
    process.exit(1);
  }

  console.log(`mode: ${DRY_RUN ? "DRY RUN (no DB/Blob writes)" : "LIVE INSERT"}${FORCE ? " + FORCE" : ""}`);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    for (const cfg of configs) {
      // Cross-check the configured subject id against the programme.
      const subj = await prisma.subject.findUnique({ where: { id: cfg.subjectId }, select: { code: true, name: true, programmeId: true } });
      if (!subj) throw new Error(`${cfg.code}: subject ${cfg.subjectId} not found`);
      if (subj.programmeId !== AHDP_PROGRAMME_ID) throw new Error(`${cfg.code}: subject belongs to another programme`);
      if (subj.code !== cfg.code) console.log(`  note: DB code is "${subj.code}", config says "${cfg.code}"`);

      const rows = await buildRows(cfg, { upload: !DRY_RUN });

      if (DRY_RUN) {
        console.log("DRY RUN — nothing written.");
        continue;
      }
      const { ids, sections } = await writeSubject(prisma, cfg, rows);
      console.log(`  inserted ${ids.length} chapters + ${sections} sections`);
      await verify(prisma, cfg);
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log("\nDone.");
}

main().catch((e) => {
  console.error("\nFAILED:", e.message || e);
  process.exit(1);
});
