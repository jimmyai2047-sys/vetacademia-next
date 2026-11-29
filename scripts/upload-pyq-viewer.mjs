// Upload the static PYQ viewer (scripts/pyq-viewer/) to R2.
//
// The viewer is hosted on the SAME CDN host as the PDFs (media.vetacademia.in)
// so its PDF fetches are same-origin — no CORS headers, no CSP changes, no
// Next.js server involvement (cost rule 1: large files stay off the app server).
// The subject page iframes:
//   https://media.vetacademia.in/pyq-viewer/v1/index.html?src=<pdf url>
//
// The path embeds a version (v1/…): files are uploaded with immutable caching,
// so pushing viewer changes means bumping VERSION below (and in
// src/components/pyq-section.tsx), never overwriting a live path.
//
// Usage (from the repo root, .env holds R2 creds):
//   node scripts/upload-pyq-viewer.mjs            # upload missing/changed
//   node scripts/upload-pyq-viewer.mjs --dry-run  # show what would change
//
// Idempotent: an object whose size already matches is skipped.

import "dotenv/config";
import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative, sep } from "path";
import { fileURLToPath } from "url";
import {
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const DRY_RUN = process.argv.includes("--dry-run");
const VERSION = "v1"; // must match src/components/pyq-section.tsx
const SRC_DIR = fileURLToPath(new URL("./pyq-viewer/", import.meta.url));
const KEY_PREFIX = `pyq-viewer/${VERSION}`;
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
  forcePathStyle: true,
});
const bucket = requireEnv("R2_BUCKET");
const mediaBase = requireEnv("R2_PUBLIC_BASE_URL").replace(/\/+$/, "");

// Correct MIME types matter: ES modules and the worker are refused without a
// JS type, and .wasm needs application/wasm for streaming compilation.
function contentType(rel) {
  const ext = rel.slice(rel.lastIndexOf(".")).toLowerCase();
  if (ext === ".html") return "text/html; charset=utf-8";
  if (ext === ".mjs" || ext === ".js")
    return "text/javascript; charset=utf-8";
  if (ext === ".wasm") return "application/wasm";
  if (ext === ".json") return "application/json";
  if (ext === ".css") return "text/css; charset=utf-8";
  if (ext === ".txt" || rel.toUpperCase().startsWith("LICENSE"))
    return "text/plain; charset=utf-8";
  return "application/octet-stream";
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

async function main() {
  const files = walk(SRC_DIR);
  const stats = { uploaded: 0, skipped: 0, failed: 0 };

  for (const file of files) {
    const rel = relative(SRC_DIR, file).split(sep).join("/");
    const key = `${KEY_PREFIX}/${rel}`;
    const body = readFileSync(file);

    let skip = false;
    try {
      const head = await s3.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key })
      );
      skip = head.ContentLength === body.length;
    } catch {
      // not uploaded yet
    }

    if (skip) {
      stats.skipped++;
      console.log(`SKIP    ${key} (${(body.length / 1024).toFixed(0)} KB)`);
      continue;
    }
    if (DRY_RUN) {
      console.log(`DRY     ${key} (${(body.length / 1024).toFixed(0)} KB)`);
      stats.uploaded++;
      continue;
    }

    try {
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: contentType(rel),
          CacheControl: IMMUTABLE_CACHE,
        })
      );
      stats.uploaded++;
      console.log(`PUT     ${key} (${(body.length / 1024).toFixed(0)} KB)`);
    } catch (err) {
      stats.failed++;
      console.error(`FAIL    ${key}: ${err.message}`);
    }
  }

  console.log(
    `\n${DRY_RUN ? "[dry-run] " : ""}uploaded ${stats.uploaded} | ` +
      `skipped ${stats.skipped} | failed ${stats.failed}`
  );
  if (!DRY_RUN && stats.uploaded > 0) {
    console.log(`viewer: ${mediaBase}/${KEY_PREFIX}/index.html`);
  }
  if (stats.failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
