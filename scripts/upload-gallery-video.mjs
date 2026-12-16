import "dotenv/config";
import { createHash } from "crypto";
import { readFileSync, statSync } from "fs";
import {
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// ─────────────────────────────────────────────────────────────────────────────
// Publish a video into the Media Gallery (/gallery).
//
// The gallery's Videos tab reads LiveClass rows that carry a recordingUrl
// (src/app/gallery/page.tsx) — there is no separate gallery-video table, and
// the page deliberately filters on the URL rather than on the status dropdown.
// Publishing therefore means two things:
//   1. the MP4 goes straight to R2 at media.vetacademia.in/gallery/<file>
//      with an immutable cache header — never through the Next.js server;
//   2. a LiveClass row is inserted with status ENDED and that R2 URL as its
//      recordingUrl, which is exactly what the gallery queries. status ENDED
//      also lists it under /live-classes → Recordings, while SCHEDULED/LIVE
//      rows would leak onto the home events strip (they only show those two).
//      isDemo: true keeps the class page open to signed-out visitors.
//
// Usage:
//   node scripts/upload-gallery-video.mjs               # dry run (default)
//   node scripts/upload-gallery-video.mjs --write       # upload + insert
//   node scripts/upload-gallery-video.mjs <file> --write
//
// Idempotent: an object already at the key with the same byte size is not
// re-uploaded, and a row already holding the recordingUrl is not re-inserted.
// The object key carries the version suffix (…-v4.mp4), so a new cut of the
// video is a new key — which is what lets Cache-Control stay immutable.

const DRY_RUN = !process.argv.includes("--write");
const positional = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const FILE =
  positional[0] ??
  "C:\\Users\\dell\\Downloads\\VetAcademia_Short_Ruminant_Stomach_v4.mp4";

const R2_KEY = "gallery/ruminant-stomach-short-v4.mp4";
const PUBLIC_BASE = process.env.R2_PUBLIC_BASE_URL || "https://media.vetacademia.in";
const RECORDING_URL = `${PUBLIC_BASE}/${R2_KEY}`;
const CACHE_CONTROL = "public, max-age=31536000, immutable";

// The gallery card shows badge (exam) · subject · title · date.
const ROW = {
  title: "Ruminant Stomach — Short",
  description:
    "A 57-second short on the ruminant stomach — watch it from the Media Gallery.",
  exam: "other", // renders as the "General" badge
  subject: "Anatomy",
  duration: 1, // minutes (the file is 57 s)
  status: "ENDED",
  isDemo: true,
};

function need(v) {
  const val = process.env[v];
  if (!val) throw new Error(`Missing env var ${v}`);
  return val;
}

// ── file ─────────────────────────────────────────────────────────────────────
let fileBuf;
let fileSize;
try {
  fileSize = statSync(FILE).size;
  fileBuf = readFileSync(FILE);
} catch (e) {
  console.error(`Cannot read video file: ${FILE}\n  ${e.message}`);
  process.exit(1);
}
const sha = createHash("sha256").update(fileBuf).digest("hex");
console.log(`file    : ${FILE}`);
console.log(`size    : ${(fileSize / 1024 / 1024).toFixed(1)} MB  sha256=${sha.slice(0, 16)}…`);
if (fileSize < 1024 * 1024) {
  console.error("Refusing: file is under 1 MB, probably not the real video.");
  process.exit(1);
}

// ── clients ──────────────────────────────────────────────────────────────────
const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${need("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: need("R2_ACCESS_KEY_ID"),
    secretAccessKey: need("R2_SECRET_ACCESS_KEY"),
  },
});
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: need("DATABASE_URL") }),
});

async function objectState() {
  try {
    const head = await s3.send(
      new HeadObjectCommand({ Bucket: need("R2_BUCKET"), Key: R2_KEY })
    );
    return { exists: true, size: head.ContentLength ?? null };
  } catch {
    return { exists: false, size: null };
  }
}

async function rowState() {
  const row = await prisma.liveClass.findFirst({
    where: { recordingUrl: RECORDING_URL },
    select: { id: true, title: true, status: true, scheduledAt: true },
  });
  return row;
}

const obj = await objectState();
const existingRow = await rowState();

console.log("\nplan");
console.log(`  object : ${PUBLIC_BASE}/${R2_KEY}`);
console.log(`          exists=${obj.exists}${obj.size != null ? ` (${(obj.size / 1024 / 1024).toFixed(1)} MB)` : ""}  Cache-Control: ${CACHE_CONTROL}  Content-Type: video/mp4`);
console.log(`  row    : ${JSON.stringify(ROW)} scheduledAt=now`);
console.log(`          exists=${existingRow ? `${existingRow.id} (${existingRow.status})` : false}`);
console.log(`  gallery: /gallery → Videos tab, sorted by date → appears first`);

if (existingRow && obj.exists && obj.size === fileSize) {
  console.log("\nNothing to do — object and row already in place.");
  await prisma.$disconnect();
  process.exit(0);
}

if (DRY_RUN) {
  console.log("\n[dry run] no changes made. Re-run with --write to publish.");
  await prisma.$disconnect();
  process.exit(0);
}

// ── upload (browser-sized files go direct to R2; this never touches Next) ───
if (obj.exists && obj.size === fileSize) {
  console.log("\nobject already at key with matching size — skipping upload.");
} else {
  if (obj.exists) {
    console.warn(`\nWARNING: object exists but size differs (${obj.size} vs ${fileSize}) — overwriting ${R2_KEY}.`);
  }
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await s3.send(
        new PutObjectCommand({
          Bucket: need("R2_BUCKET"),
          Key: R2_KEY,
          Body: fileBuf,
          ContentType: "video/mp4",
          CacheControl: CACHE_CONTROL,
        })
      );
      lastErr = null;
      break;
    } catch (e) {
      lastErr = e;
      console.error(`  upload attempt ${attempt} failed (${e.message.slice(0, 80)})`);
      if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
  if (lastErr) {
    console.error("\nUPLOAD FAILED — no row inserted.");
    await prisma.$disconnect();
    process.exit(1);
  }
  console.log(`\nuploaded -> ${R2_KEY}`);
}

// ── gallery row ──────────────────────────────────────────────────────────────
let row = existingRow;
if (row) {
  console.log(`row already exists (${row.id}) — not re-inserting.`);
} else {
  row = await prisma.liveClass.create({
    data: {
      ...ROW,
      scheduledAt: new Date(),
      recordingUrl: RECORDING_URL,
      order: 0,
    },
    select: { id: true, title: true, status: true, scheduledAt: true },
  });
  console.log(`row     -> LiveClass ${row.id}`);
}

const after = await objectState();
console.log("\nresult");
console.log(`  object exists=${after.exists} size=${after.size} (expected ${fileSize})`);
console.log(`  row    id=${row.id} status=${row.status}`);
console.log(`  url    ${RECORDING_URL}`);

if (!after.exists || after.size !== fileSize) {
  console.error("\nVERIFY FAILED: uploaded object does not match the local file.");
  await prisma.$disconnect();
  process.exit(1);
}

await prisma.$disconnect();
console.log("\nOK — publish complete. Check /gallery → Videos.");
