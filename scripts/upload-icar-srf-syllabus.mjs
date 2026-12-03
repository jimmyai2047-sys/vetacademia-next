// Upload the AICE JRF/SRF (PhD) syllabus PDF — Veterinary and Animal Science
// subjects (codes 17–33 + 67) — straight to R2 and print the public CDN URL
// that the HTML syllabus page (/examinations/icar-srf/syllabus) links to.
// No database row: the syllabus page is static and links the URL directly.
//
// Standing rules honoured here:
//   Rule 1 — bytes never touch the Next.js server: local machine -> R2 directly
//            (S3 API); the site serves/links the public CDN URL only.
//   Rule 2 — content-addressed key + `Cache-Control: public, max-age=31536000,
//            immutable`, so the object caches for a year and changed bytes can
//            never be served stale (new hash => new key).
//
// Usage (run from the repo root; .env holds the R2 creds):
//   node scripts/upload-icar-srf-syllabus.mjs --dry-run   # preview, no writes
//   node scripts/upload-icar-srf-syllabus.mjs            # upload + print URL
//
// Idempotent: the key embeds a SHA-1 of the file and an existing object is
// skipped, so re-running is safe.

import "dotenv/config";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import {
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const DRY_RUN = process.argv.includes("--dry-run");

const SRC_PDF =
  "D:/Preparation for Competitive Examinations/Examination/ICAR P.G. Entrance Examination (M.V.Sc & Ph.D.)/ICAR Ph.D. Entrance Examination/Syllabus AICE JRF_SRF (PhD) Veterinary and Animal Science.pdf";

const IMMUTABLE_CACHE = "public, max-age=31536000, immutable"; // rule 2

function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`FATAL: ${name} is missing from .env`);
    process.exit(1);
  }
  return v;
}

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${requireEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
    secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
  },
  forcePathStyle: true, // same shape as src/lib/r2.ts
});
const bucket = requireEnv("R2_BUCKET");
const mediaBase = requireEnv("R2_PUBLIC_BASE_URL").replace(/\/+$/, "");

async function main() {
  const buf = readFileSync(SRC_PDF);
  if (buf.subarray(0, 4).toString("latin1") !== "%PDF")
    throw new Error("source is not a PDF (bad magic bytes)");

  // Content-addressed key: same bytes -> same key (idempotent), changed bytes
  // -> new key (the immutable cache can never serve stale content).
  const hash = createHash("sha1").update(buf).digest("hex").slice(0, 12);
  const key = `syllabus/icar-aice-srf-phd/vet-animal-science-${hash}.pdf`;
  const url = `${mediaBase}/${key}`;
  const sizeKb = (buf.length / 1024).toFixed(0);

  console.log(`source : ${SRC_PDF}`);
  console.log(`size   : ${sizeKb} KB`);
  console.log(`key    : ${key}`);

  const exists = await s3
    .send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
    .then(() => true)
    .catch(() => false);

  if (exists) {
    console.log(`SKIP    object already exists (idempotent re-run)`);
    console.log(`URL     ${url}`);
    return;
  }

  if (DRY_RUN) {
    console.log(`DRY     would upload ${sizeKb} KB -> ${key}`);
    console.log(`URL     ${url}`);
    return;
  }

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buf,
      ContentType: "application/pdf",
      CacheControl: IMMUTABLE_CACHE,
    })
  );
  console.log(`UPLOAD  ${sizeKb} KB -> ${key}`);
  console.log(`URL     ${url}`);
}

main().catch((e) => {
  console.error("FATAL:", e);
  process.exit(1);
});
