import "dotenv/config";
import mammoth from "mammoth";
import JSZip from "jszip";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import sanitizeHtml from "sanitize-html";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Upload the B.V.Sc & A.H. "Animal Genetics and Breeding" textbook
// (Animal_Genetics_and_Breeding_EXPANDED_fact_checked.docx) into the site —
// the same pipeline as the upload-bvsc-vsr / -vmi / -anatomy / -lpm / -vph
// books, with three source-specific differences:
//
//   Source fix: the DOCX has an unmatched w:fldChar "end" in word/document.xml
//           (begin=9 / separate=9 / end=10) that crashes mammoth's
//           body-reader (complexFieldStack.pop() on an empty stack). Field
//           plumbing (w:fldChar / w:instrText / w:delInstrText) is therefore
//           stripped from an IN-MEMORY copy of every word/*.xml part before
//           conversion — the original file is never modified and field
//           RESULTS (visible text) survive.
//
//   Book  : 543 <h1> headings — h1 #0–#7 front matter (skipped), h1 #8–#541
//           = 534 content sections, h1 #542 "Master Reference List" starts the
//           960 KB back matter (dropped). Section headings are numbered
//           "N.Y Title" (e.g. "21.1 Linkage"); chapters are the shared first
//           number N (1..51). Chapter TITLES come from the book's Contents
//           page, not from any heading. Units (from Contents):
//             I   ch 1–16  Biostatistics and Computer Application
//             II  ch 17–32 Principles of Animal and Population Genetics
//             III ch 33–51 Principles of Animal Breeding
//           ch 16 / 32 / 51 open with "Practical Syllabus and Record" →
//           PRACTICAL; the other 48 are THEORY.
//   Rows  : 51 Chapter rows split on <h1> into 534 ChapterSection
//           "lectures". Titles are zero-padded "Chapter NN: <title>";
//           tags ["BVSC","BVSC-AGB-201","theory|practical","ch-NN"].
//   MCQs  : every chapter has one "<N>.<M> Multiple Choice Questions" h1
//           section — 20 stems as <p><strong>N.</strong>\tstem</p> with each
//           option set in a 2×2 <table> of <td><p>(a) …</p></td> cells, then
//           <h3>Answer Key</h3> + a table of "N. (x)" cells (5 per row).
//           Those 51 × 20 = 1020 MCQs become
//             (a) ChapterMcq rows → /reader/[id]/practice, and
//             (b) one MockTest + 20 Question rows per chapter, titled
//                 "BVSC-AGB-201 Ch-NN: <topic> - Mock Test (20 MCQs)" →
//                 the "Chapter Mock Test" card at the end of that chapter
//                 (reader matches it through the ch-NN tag / "Ch-NN" title).
//           MCQ text also stays visible in the chapter content (AHDP rule).
//   Images: embedded figures re-encoded to WebP (q85, max 1600px) straight to
//           R2 (media.vetacademia.in/chapters/bvsc-agb/) with immutable
//           cache headers — never through the Next.js server.
//   Replaces: the 6 empty stubs (3 THEORY + 3 PRACTICAL, all < 60 chars,
//             no sections/MCQs) — snapshotted to ChapterRevision first.
//             MVSC-AGB / PHD-AGB / AHDP-ABG-101 are NOT touched.
//
// Usage:
//   node scripts/upload-bvsc-agb.mjs                 # DRY RUN (default)
//   node scripts/upload-bvsc-agb.mjs --write         # insert into the DB
//   node scripts/upload-bvsc-agb.mjs --write --force # replace + snapshot
//   node scripts/upload-bvsc-agb.mjs --verify-only   # re-check DB counts
//
// Safety: without --write nothing is written (no DB, no R2). Without --force a
// subject that already holds real chapters aborts instead of being replaced;
// every replaced chapter is snapshotted to ChapterRevision (reason "replace").
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = "cmsqtre6l0062wwk5ajo15nm1"; // B.V.Sc & A.H. | Animal Genetics and Breeding
const SUBJECT_CODE = "BVSC-AGB-201";
const PROGRAMME_ID = "cmsqtq5k00001wwk5lrs3dpz5"; // B.V.Sc & A.H.
const AUTHOR = "Dr. Ashok Baindha";
const DOCX =
  "D:/Preparation for Competitive Examinations/Books/B.V.Sc & A.H/Animal Breeding and Genetics/Animal_Genetics_and_Breeding_EXPANDED_fact_checked.docx";

const WRITE = process.argv.includes("--write");
const DRY_RUN = !WRITE;
const FORCE = process.argv.includes("--force");
const SAMPLE = process.argv.includes("--sample");

const EXPECTED_H1 = 543; // 8 front matter + 534 content + 1 back matter
const CONTENT_H1_START = 8; // first content h1 = "1.1 Why a Veterinarian Needs Statistics"
const BACK_MATTER_H1 = 542; // "Master Reference List for the Revised Undergraduate Edition"
const EXPECTED_CHAPTERS = 51;
const THEORY_TOTAL = 48;
const PRACTICAL_TOTAL = 3;
const PRACTICAL_CHAPTERS = new Set([16, 32, 51]); // open with "Practical Syllabus and Record"
const MCQ_CHAPTERS = 51;
const MCQS_PER_CHAPTER = 20;
const EXPECTED_MCQS = MCQ_CHAPTERS * MCQS_PER_CHAPTER; // 1020
// Dry-run validated: h1 #8..#541 grouped by chapter = 534 sections.
const EXPECTED_SECTIONS = 534;

const IMG_PREFIX = "chapters/bvsc-agb/";
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";

// ── Book plan: chapter number → syllabus unit (from the Contents page) ──────
const UNIT_OF_CHAPTER = (n) => (n <= 16 ? 1 : n <= 32 ? 2 : 3);

// ── Chapter titles (from the book's Contents page, not from headings) ───────
const TITLES = {
  1: "Introduction to Biostatistics: Concepts, Data and Variables",
  2: "Collection, Classification and Tabulation of Data",
  3: "Graphical and Diagrammatic Representation of Data",
  4: "Measures of Central Tendency",
  5: "Measures of Dispersion",
  6: "Probability and Theoretical Distributions",
  7: "Moments, Skewness and Kurtosis",
  8: "Correlation and Regression",
  9: "Sampling Methods and Sampling Distributions",
  10: "Tests of Hypothesis: t-test and Z-test",
  11: "Chi-square Test",
  12: "Design of Experiments and Analysis of Variance: CRD and RBD",
  13: "Introduction to Non-parametric Tests",
  14: "Computer Fundamentals, Languages and Database Management",
  15: "MS-Office, Data Analysis in Excel, Networks, Internet and E-mail",
  16: "Practical Manual for Unit 1: Biostatistics and Computer Application",
  17: "History of Genetics, Cell Division and Chromosomes of Livestock and Poultry",
  18: "Mendelian Inheritance: Monohybrid and Dihybrid Crosses",
  19: "Modified Mendelian Inheritance: Interaction of Alleles and Genes, Multiple Alleles and Lethal Genes",
  20: "Sex Determination and Sex-linked, Sex-limited and Sex-influenced Inheritance",
  21: "Linkage, Crossing Over and Genetic Maps",
  22: "Mutation and Chromosomal Aberrations",
  23: "Cytogenetics and Extra-chromosomal (Cytoplasmic) Inheritance",
  24: "Molecular Genetics: Nucleic Acids, the Gene, DNA Replication and Gene Expression",
  25: "Molecular Techniques and Genetic Markers in Animal Breeding",
  26: "Population Genetics: Gene and Genotype Frequencies and the Hardy–Weinberg Law",
  27: "Forces Changing Gene Frequency: Mutation, Migration, Selection and Drift",
  28: "Quantitative Genetics: Genotypic Value, Average Effect and Breeding Value",
  29: "Components of Variance, Genotype–Environment Correlation and Interaction",
  30: "Heritability and Repeatability",
  31: "Genetic and Phenotypic Correlations and Correlated Response",
  32: "Practical Manual for Unit 2: Principles of Animal and Population Genetics",
  33: "History of Animal Breeding, Classification of Breeds and Economic Characters",
  34: "Selection: Types, Response to Selection and Factors Affecting It",
  35: "Bases of Selection: Individual, Pedigree, Family, Sib, Progeny, Combined and Indirect",
  36: "Methods of Selection for One and Several Traits: Tandem, Independent Culling and Selection Index",
  37: "Systems of Mating: Random, Assortative, Inbreeding and Outbreeding",
  38: "Inbreeding, Coefficient of Relationship and Inbreeding Depression",
  39: "Outbreeding, Heterosis, Combining Ability and Systems of Crossbreeding",
  40: "Breeding Strategies for Dairy Cattle and Buffalo",
  41: "Breeding Strategies for Sheep, Goat, Swine and Poultry",
  42: "Sire Evaluation: Progeny Testing, Contemporary Comparison and BLUP",
  43: "Open Nucleus Breeding System and Development of New Breeds and Strains",
  44: "Breeding Policies and Programmes in the State and the Country",
  45: "Conservation of Livestock and Poultry Genetic Resources",
  46: "Reproductive and Biotechnological Tools in Animal Breeding",
  47: "Breeding for Disease Resistance",
  48: "Breeding of Dogs and Cats",
  49: "Pet Birds and Population Dynamics of Wild Animals",
  50: "Planned Breeding and Conservation Breeding of Zoo and Wild Animals",
  51: "Practical Manual for Unit 3: Principles of Animal Breeding",
};

// ── Word field-code strip (mammoth crash fix, in-memory only) ───────────────
const stripFields = (xml) =>
  xml
    .replace(/<w:fldChar\b[^>]*\/>/g, "")
    .replace(/<w:fldChar\b[^>]*>[\s\S]*?<\/w:fldChar>/g, "")
    .replace(/<w:instrText\b[^>]*>[\s\S]*?<\/w:instrText>/g, "")
    .replace(/<w:delInstrText\b[^>]*>[\s\S]*?<\/w:delInstrText>/g, "");

// ── Image pipeline ─────────────────────────────────────────────────────────
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;

const INLINE_IMG_RE =
  /<img\b[^>]*\ssrc=["'](data:image\/([a-zA-Z0-9.+-]+);base64,([^"']+))["'][^>]*>/gi;
const H1_RE = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
const P_RE = /<p[^>]*>([\s\S]*?)<\/p>/gi;
const TABLE_RE = /<table[^>]*>[\s\S]*?<\/table>/gi;
const CELL_RE = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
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

// Section content starts below its own <h1>, so re-level the headings: the
// book's h2 subsections ("1.2.1 Definitions") stay h2, the lone h3s (the 51
// "Answer Key" headings — no h2 parent in those sections) become h2, anything
// deeper drops to h3. h1 never occurs here (sections split on it) but is
// demoted defensively. Source histogram: h1=543 h2=133 h3=51.
function fixHeadings(html) {
  return html
    .replace(/<\/?h1\b/gi, (m) => m.replace("h1", "h2"))
    .replace(/<\/?h3\b/gi, (m) => m.replace("h3", "h2"))
    .replace(/<\/?h[456]\b/gi, (m) => m.replace(/h[456]/, "h3"));
}

// Split a chapter body on <h1> (this book's section-level headings). The body
// always starts AT its first <h1>, so there is never a pre-section.
function splitSections(body) {
  const matches = [...body.matchAll(H1_RE)];
  if (!matches.length) return [];
  const sections = [];
  const pre = body.slice(0, matches[0].index);
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : body.length;
    const title = decode(plain(matches[i][1])).replace(/\s+/g, " ").slice(0, 200);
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

// ── End-of-chapter MCQ parsing ─────────────────────────────────────────────
// Book format (one "<N>.<M> Multiple Choice Questions" h1 section per chapter):
//   <p><strong>1.</strong>\tstem</p>
//   <table><tr><td><p>(a) …</p></td><td><p>(b) …</p></td></tr>
//          <tr><td><p>(c) …</p></td><td><p>(d) …</p></td></tr></table>   ×20
//   <h3>Answer Key</h3>
//   <table>… <p><strong>1. (b)</strong></p> … (5 pairs per row) … </table>
function parseMcqSection(seg) {
  const keyPos = seg.search(/<h3[^>]*>\s*Answer Key\s*<\/h3>/i);
  if (keyPos < 0) return { error: "no Answer Key h3" };
  const body = seg.slice(0, keyPos);
  const keyTables = [...seg.slice(keyPos).matchAll(TABLE_RE)];
  if (!keyTables.length) return { error: "no answer key table" };
  const keyTable = keyTables[0][0];

  // Answers: cells like "1. (b)" (any non-matching cell — headers etc. — is skipped).
  const answers = new Map();
  for (const c of keyTable.matchAll(CELL_RE)) {
    const txt = decode(plain(c[1]));
    const m = txt.match(/(\d{1,2})\.\s*\(([A-Da-d])\)/);
    if (m) answers.set(Number(m[1]), m[2].toUpperCase());
  }
  if (!answers.size) return { error: "key table has no N. (x) cells" };

  // Tokens in document order: stems (numbered paragraphs OUTSIDE tables) and
  // option tables. They must alternate stem → table → stem → table → …
  const tables = [...body.matchAll(TABLE_RE)];
  const tableRanges = tables.map((t) => [t.index, t.index + t[0].length]);
  const inTable = (at) => tableRanges.some(([s, e]) => at >= s && at < e);

  // Two stem shapes occur in the source (5 chapters use the second for one
  // question each): <strong>N.</strong>\ttext  and  <strong>N.text</strong>.
  const events = [];
  for (const p of body.matchAll(P_RE)) {
    if (inTable(p.index)) continue;
    const sm = p[1].match(/^\s*<strong>\s*([\s\S]*?)<\/strong>\s*([\s\S]*)$/);
    if (!sm) continue;
    const num = sm[1].match(/^(\d{1,2})\.\s*([\s\S]*)$/);
    if (!num) continue;
    events.push({
      kind: "stem",
      at: p.index,
      n: Number(num[1]),
      stemHtml: num[2] + sm[2], // text after "N." inside <strong> + text after </strong>
    });
  }
  for (const t of tables) events.push({ kind: "table", at: t.index, html: t[0] });
  events.sort((a, b) => a.at - b.at);

  const errors = [];
  const pairs = [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (i % 2 === 0) {
      if (ev.kind !== "stem") {
        errors.push(`expected a stem, found an option table at +${ev.at}`);
        break;
      }
    } else if (ev.kind !== "table") {
      errors.push(`missing option table after Q${events[i - 1].n ?? "?"}`);
      break;
    } else {
      pairs.push({ stem: events[i - 1], table: ev });
    }
  }

  const mcqs = [];
  const seen = new Set();
  for (const { stem, table } of pairs) {
    if (seen.has(stem.n)) { errors.push(`duplicate stem Q${stem.n}`); continue; }
    seen.add(stem.n);

    // Options: 4 cells, each "(x) text", labels a–d in document order.
    const cells = [...table.html.matchAll(CELL_RE)].map((c) => decode(plain(c[1])));
    if (cells.length !== 4) { errors.push(`Q${stem.n}: ${cells.length} option cells (want 4)`); continue; }
    const opts = [];
    const labels = [];
    let bad = null;
    for (const cell of cells) {
      const m = cell.match(/^\(\s*([A-Da-d])\s*\)\s*([\s\S]*)$/);
      if (!m) { bad = `bad option cell "${cell.slice(0, 50)}"`; break; }
      labels.push(m[1].toUpperCase());
      opts.push(m[2].replace(/\s+/g, " ").trim());
    }
    if (bad) { errors.push(`Q${stem.n}: ${bad}`); continue; }
    if (labels.join("") !== "ABCD") { errors.push(`Q${stem.n}: labels ${labels.join(",")} (want a,b,c,d)`); continue; }
    if (opts.some((o) => !o)) { errors.push(`Q${stem.n}: empty option`); continue; }

    const letter = answers.get(stem.n);
    if (!letter) { errors.push(`Q${stem.n}: no answer in key`); continue; }
    const stemText = decode(plain(stem.stemHtml));
    if (!stemText) { errors.push(`Q${stem.n}: empty stem`); continue; }

    const correctIndex = "ABCD".indexOf(letter);
    mcqs.push({
      n: stem.n,
      question: stemText,
      options: opts,
      correctIndex,
      explanation: `Correct answer — (${letter}) ${opts[correctIndex]}`,
    });
  }

  if (pairs.length !== MCQS_PER_CHAPTER) {
    errors.push(`${pairs.length} stem/table pairs (want ${MCQS_PER_CHAPTER})`);
  }
  if (answers.size !== MCQS_PER_CHAPTER) {
    errors.push(`key has ${answers.size} answers (want ${MCQS_PER_CHAPTER})`);
  }
  if (mcqs.length !== answers.size) {
    errors.push(`parsed ${mcqs.length} mcqs but key has ${answers.size} answers`);
  }
  return { mcqs, answers: answers.size, errors };
}

function normalizeChapterTitle(n) {
  const raw = TITLES[n];
  if (!raw) throw new Error(`no Contents title for chapter ${n}`);
  return `Chapter ${pad2(n)}: ${raw}`.slice(0, 200);
}

// ── Build rows (no writes) ─────────────────────────────────────────────────
async function buildRows({ upload }) {
  console.log(`\n=== ${SUBJECT_CODE} | Animal Genetics and Breeding (B.V.Sc & A.H.) ===`);
  console.log("source:", DOCX);
  const buffer = readFileSync(DOCX);
  console.log(`read ${(buffer.length / 1024 / 1024).toFixed(1)} MB, stripping Word field codes...`);

  // In-memory field-code strip: this DOCX has an unmatched w:fldChar "end"
  // that crashes mammoth's body-reader. The original file is never modified.
  const zip = await JSZip.loadAsync(buffer);
  let patchedParts = 0;
  for (const name of Object.keys(zip.files)) {
    if (!/^word\/.*\.xml$/i.test(name)) continue;
    const xml = await zip.file(name).async("string");
    const out = stripFields(xml);
    if (out !== xml) {
      zip.file(name, out);
      patchedParts++;
    }
  }
  const patched = patchedParts ? await zip.generateAsync({ type: "nodebuffer" }) : buffer;
  console.log(`  field codes stripped from ${patchedParts} xml part(s)`);

  console.log("converting with mammoth...");
  const t0 = Date.now();
  const { value: html } = await mammoth.convertToHtml(
    { buffer: patched },
    { convertImage: mammoth.images.dataUri }
  );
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
  if (h1Title(CONTENT_H1_START) !== "1.1 Why a Veterinarian Needs Statistics") {
    throw new Error(
      `h1 #${CONTENT_H1_START} is "${h1Title(CONTENT_H1_START).slice(0, 60)}", ` +
        `expected "1.1 Why a Veterinarian Needs Statistics"`
    );
  }
  if (!h1Title(BACK_MATTER_H1).startsWith("Master Reference List")) {
    throw new Error(`h1 #${BACK_MATTER_H1} is "${h1Title(BACK_MATTER_H1).slice(0, 60)}", expected the back-matter reference list`);
  }

  // Group content h1s (#8..#541) by chapter: "N.Y Title" → chapter N.
  const chapters = new Map();
  for (let i = CONTENT_H1_START; i < BACK_MATTER_H1; i++) {
    const t = h1Title(i);
    const m = t.match(/^(\d{1,2})\.(\d{1,2})\s+(.+)$/);
    if (!m) throw new Error(`h1 #${i} "${t.slice(0, 70)}" does not match the N.Y section pattern`);
    const n = Number(m[1]);
    if (!chapters.has(n)) chapters.set(n, []);
    const secs = chapters.get(n);
    const y = Number(m[2]);
    if (secs.length && y <= secs[secs.length - 1].y) {
      throw new Error(`chapter ${n}: section number ${m[1]}.${m[2]} does not increase`);
    }
    secs.push({ i, y, title: t });
  }
  const nums = [...chapters.keys()].sort((a, b) => a - b);
  if (nums.length !== EXPECTED_CHAPTERS || nums[0] !== 1 || nums[nums.length - 1] !== EXPECTED_CHAPTERS) {
    throw new Error(`chapters group to ${nums.length} (${nums[0]}..${nums[nums.length - 1]}), expected 1..${EXPECTED_CHAPTERS}`);
  }
  const sectionTotal = [...chapters.values()].reduce((s, v) => s + v.length, 0);
  if (sectionTotal !== EXPECTED_SECTIONS) {
    throw new Error(`grouped ${sectionTotal} sections, expected ${EXPECTED_SECTIONS}`);
  }

  const rows = [];
  const mcqTotals = { chapters: 0, questions: 0, parseErrors: [] };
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

    if (sectionsOut.length !== row.expectedSections) {
      throw new Error(`${row.title}: split into ${sectionsOut.length} sections, grouped ${row.expectedSections}`);
    }

    rows.push({
      ...row,
      body: undefined,
      expectedSections: undefined,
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

  // ── 51 chapters (content h1 #8–#541) ─────────────────────────────────────
  for (let n = 1; n <= EXPECTED_CHAPTERS; n++) {
    const secs = chapters.get(n);
    const startAt = h1s[secs[0].i].index;
    const endAt =
      n < EXPECTED_CHAPTERS
        ? h1s[chapters.get(n + 1)[0].i].index
        : h1s[BACK_MATTER_H1].index; // drop the 960 KB reference-list back matter
    const body = html.slice(startAt, endAt);

    // Practical chapters open with "Practical Syllabus and Record".
    const opensPractical = /^Practical Syllabus and Record/i.test(
      secs[0].title.replace(/^\d{1,2}\.\d{1,2}\s+/, "")
    );
    if (opensPractical !== PRACTICAL_CHAPTERS.has(n)) {
      throw new Error(
        `chapter ${n} first section "${secs[0].title.slice(0, 60)}" — practical=${opensPractical}, ` +
          `plan says ${PRACTICAL_CHAPTERS.has(n)}`
      );
    }

    // The chapter's MCQ section: "<N>.<M> Multiple Choice Questions".
    const mcqSecs = secs.filter((s) => /Multiple Choice Questions$/i.test(s.title));
    if (mcqSecs.length !== 1) {
      throw new Error(`chapter ${n}: ${mcqSecs.length} MCQ sections (want 1)`);
    }
    const mcqSec = mcqSecs[0];
    const mcqEnd = mcqSec.i + 1 < h1s.length ? h1s[mcqSec.i + 1].index : html.length;
    const mcqSeg = html.slice(h1s[mcqSec.i].index + h1s[mcqSec.i][0].length, mcqEnd);
    const parsed = parseMcqSection(mcqSeg);
    if (parsed.error) throw new Error(`Ch ${pad2(n)}: ${parsed.error}`);
    for (const e of parsed.errors) mcqTotals.parseErrors.push(`Ch ${pad2(n)} ${e}`);
    if (parsed.mcqs.length !== MCQS_PER_CHAPTER) {
      mcqTotals.parseErrors.push(`Ch ${pad2(n)}: ${parsed.mcqs.length} MCQs (want ${MCQS_PER_CHAPTER})`);
    }
    mcqTotals.chapters++;
    mcqTotals.questions += parsed.mcqs.length;
    if (SAMPLE && [1, 25, 51].includes(n)) {
      for (const m of parsed.mcqs.slice(0, 2)) {
        console.log(
          `      Q${m.n}: ${m.question.slice(0, 110)}\n` +
            `        ${m.options.map((o, k) => (k === m.correctIndex ? `[${o}]` : o)).join(" | ").slice(0, 240)}`
        );
      }
    }

    const type = PRACTICAL_CHAPTERS.has(n) ? "PRACTICAL" : "THEORY";
    await pushRow({
      no: n,
      title: normalizeChapterTitle(n),
      bookTitle: TITLES[n],
      unitNumber: UNIT_OF_CHAPTER(n),
      type,
      tag: `ch-${pad2(n)}`,
      tags: ["BVSC", SUBJECT_CODE, type.toLowerCase(), `ch-${pad2(n)}`],
      expectedSections: secs.length,
      body,
      mcqs: parsed.mcqs,
      mockKind: "chapter",
    });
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

  // ── Plan validation ───────────────────────────────────────────────────────
  const th = rows.filter((r) => r.type === "THEORY").length;
  const pr = rows.filter((r) => r.type === "PRACTICAL").length;
  if (rows.length !== EXPECTED_CHAPTERS) {
    throw new Error(`plan mismatch: ${rows.length} rows (want ${EXPECTED_CHAPTERS})`);
  }
  if (th !== THEORY_TOTAL || pr !== PRACTICAL_TOTAL) {
    throw new Error(`plan mismatch: ${th} theory (want ${THEORY_TOTAL}) / ${pr} practical (want ${PRACTICAL_TOTAL})`);
  }
  const units = new Set(rows.map((r) => r.unitNumber));
  if (units.size !== 3 || [...units].some((u) => u < 1 || u > 3)) {
    throw new Error(`rows cover ${units.size} units (${[...units].sort().join(",")}), expected 1..3`);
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
            meta: { script: "upload-bvsc-agb.mjs", source: DOCX, replacedAt: new Date().toISOString() },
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
            description: `${r.title} — End-of-chapter multiple choice questions from the Animal Genetics and Breeding book (with answer key).`,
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
