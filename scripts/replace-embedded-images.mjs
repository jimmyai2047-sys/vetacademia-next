import "dotenv/config";
import { createHash } from "crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// ─────────────────────────────────────────────────────────────────────────────
// Replace base64 images still embedded in chapter HTML with their direct
// R2 (media.vetacademia.in) URLs.
//
// Upload scripts already do this while building the rows, but a transient R2
// failure leaves the data: URI in the stored content (and the cost rules say
// media must never be served from the app). This scans a subject's chapters
// and sections, uploads what is missing, and rewrites the rows.
//
// Usage:
//   node scripts/replace-embedded-images.mjs                          # DRY RUN
//   node scripts/replace-embedded-images.mjs --write                  # apply
//   node scripts/replace-embedded-images.mjs --subject <chapterId…>   # limit
// ─────────────────────────────────────────────────────────────────────────────

const SUBJECT_ID = process.argv.includes("--subject")
  ? process.argv[process.argv.indexOf("--subject") + 1]
  : "cmsqtr1ff004cwwk5wbrxmfm5"; // BVSC-VPH-101 | Veterinary Physiology
const WRITE = process.argv.includes("--write");
const IMG_PREFIX = process.argv.includes("--prefix")
  ? process.argv[process.argv.indexOf("--prefix") + 1]
  : "chapters/bvsc-vph/";
const R2_MEDIA_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";
const IMG_MAX_WIDTH = 1600;
const IMG_QUALITY = 85;
const URI_RE = /data:image\/([a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/g;

const EXT_MIME = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", gif: "image/gif", svg: "image/svg+xml" };

function r2() {
  const accountId = process.env.R2_ACCOUNT_ID;
  if (!accountId || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) {
    throw new Error("R2_* env vars are missing — cannot upload images.");
  }
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
    forcePathStyle: true,
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function uploadOne(s3, mime, b64, attempt = 1) {
  let buffer = Buffer.from(b64, "base64");
  let ext = (mime.split("/")[1] || "png").replace("+xml", "");
  if (ext === "jpeg") ext = "jpg";
  const sha = createHash("sha1").update(buffer).digest("hex").slice(0, 20);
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
  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: EXT_MIME[ext] || "application/octet-stream",
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
  } catch (e) {
    if (attempt >= 5) throw e;
    console.error(`   upload attempt ${attempt} failed (${e.message.slice(0, 60)}) — retrying in ${attempt * 2}s`);
    await sleep(attempt * 2000);
    return uploadOne(s3, mime, b64, attempt + 1);
  }
  return `${R2_MEDIA_BASE}/${key}`;
}

async function main() {
  console.log(`mode: ${WRITE ? "LIVE" : "DRY RUN (no DB / no R2 writes)"} | subject=${SUBJECT_ID} | prefix=${IMG_PREFIX}`);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    const [sections, chapters] = await Promise.all([
      prisma.chapterSection.findMany({
        where: { chapter: { subjectId: SUBJECT_ID }, content: { contains: "data:image" } },
        select: { id: true, title: true, content: true },
      }),
      prisma.chapter.findMany({
        where: { subjectId: SUBJECT_ID, content: { contains: "data:image" } },
        select: { id: true, title: true, content: true },
      }),
    ]);
    const targets = [
      ...sections.map((s) => ({ kind: "section", id: s.id, label: s.title, content: s.content })),
      ...chapters.map((c) => ({ kind: "chapter", id: c.id, label: c.title, content: c.content })),
    ];
    if (!targets.length) {
      console.log("nothing to do — no embedded images found.");
      return;
    }

    const cache = new Map(); // data URI -> public url
    let failures = 0;
    for (const t of targets) {
      const uris = [...t.content.matchAll(URI_RE)];
      const bytes = uris.reduce((s, m) => s + m[0].length, 0);
      console.log(`  ${t.kind} ${t.id} — ${uris.length} image(s), ${(bytes / 1024 / 1024).toFixed(2)} MB :: ${t.label.slice(0, 60)}`);
      if (!WRITE) continue;

      let out = t.content;
      for (const m of uris) {
        const dataUri = m[0];
        if (cache.has(dataUri)) {
          out = out.split(dataUri).join(cache.get(dataUri));
          continue;
        }
        try {
          const url = await uploadOne(r2(), m[1], m[2]);
          cache.set(dataUri, url);
          out = out.split(dataUri).join(url);
          console.log(`     -> ${url}`);
        } catch (e) {
          failures++;
          console.error(`     !! upload failed, leaving embedded: ${e.message.slice(0, 80)}`);
        }
      }
      if (out === t.content) continue;
      if (t.kind === "section") {
        await prisma.chapterSection.update({ where: { id: t.id }, data: { content: out } });
      } else {
        await prisma.chapter.update({ where: { id: t.id }, data: { content: out } });
      }
    }

    const done = targets.length;
    console.log(`\n${WRITE ? "rewrote" : "would rewrite"} ${done} row(s), ${cache.size} unique image(s) uploaded${failures ? `, ${failures} failed` : ""}`);
    if (WRITE && failures) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("\nFAILED:", e.message || e);
  process.exit(1);
});
