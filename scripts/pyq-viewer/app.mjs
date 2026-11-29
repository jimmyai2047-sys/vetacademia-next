/* Self-hosted PYQ viewer (PDF.js canvas rendering).
 *
 * Why this exists: Chrome on Android does not render PDFs inside <iframe>s
 * (its PDF viewer only works in top-level tabs), so the raw-PDF iframe showed
 * a blank white box on phones while working on desktop. Rendering the pages
 * ourselves into <canvas> works identically on every browser, and because the
 * output is a canvas there is no text layer to select/copy and no toolbar
 * with download/print buttons.
 *
 * Served from the same CDN host as the PDFs (media.vetacademia.in) so the
 * fetch below is same-origin: no CORS, no CSP changes, no server involvement.
 * Deploy = re-upload these files with scripts/upload-pyq-viewer.mjs.
 */
import * as pdfjs from "./pdf.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "./pdf.worker.min.mjs",
  import.meta.url
).href;

const statusEl = document.getElementById("status");
const spinEl = document.getElementById("spin");
const msgEl = document.getElementById("msg");
const errEl = document.getElementById("err");
const pagesEl = document.getElementById("pages");

function fail(text) {
  spinEl.style.display = "none";
  msgEl.textContent = "";
  errEl.style.display = "block";
  errEl.textContent = text;
}

// Nothing may be selected or context-menu'd (mirrors the site protections).
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("selectstart", (e) => e.preventDefault());

// Only our own PDFs may be shown here — this page must not become a viewer
// for arbitrary external URLs.
const wanted = new URLSearchParams(location.search).get("src") || "";
let srcHref;
try {
  const src = new URL(wanted, location.href);
  if (src.origin !== location.origin || !src.pathname.startsWith("/pyq/")) {
    throw new Error("origin/path check failed");
  }
  srcHref = src.href;
} catch {
  fail("This paper link is not valid.");
  throw new Error("pyq-viewer: invalid src parameter");
}

async function renderPage(doc, num, div, scale, cssW, cssH) {
  const page = await doc.getPage(num);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
  const ctx = canvas.getContext("2d", { alpha: false });
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  div.replaceChildren(canvas);
}

async function main() {
  const doc = await pdfjs.getDocument({
    url: srcHref,
    // Same-origin: these resolve next to this page on the CDN host.
    standardFontDataUrl: new URL("./standard_fonts/", import.meta.url).href,
    wasmUrl: new URL("./wasm/", import.meta.url).href,
    isEvalSupported: false,
  }).promise;

  const first = await doc.getPage(1);
  const base = first.getViewport({ scale: 1 });

  // Fit-to-width, capped at a sensible desktop width; 2x pixels max for
  // crisp text without flooding phone memory.
  const cssW = Math.min(document.documentElement.clientWidth || 360, 860);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = (cssW * dpr) / base.width;
  const cssH = Math.max(1, Math.round((base.height / base.width) * cssW));

  const placeholders = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const div = document.createElement("div");
    div.className = "page";
    div.style.width = cssW + "px";
    div.style.height = cssH + "px";
    pagesEl.appendChild(div);
    placeholders.push(div);
  }

  // Paint the first page right away, lazy-render the rest as they approach
  // the viewport (keeps memory flat on phones).
  const busy = new Set();
  const load = async (div, n) => {
    if (busy.has(div)) return;
    busy.add(div);
    try {
      await renderPage(doc, n, div, scale, cssW, cssH);
    } catch (err) {
      console.error("pyq-viewer: page render failed", err);
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        load(entry.target, placeholders.indexOf(entry.target) + 1);
      }
    },
    { rootMargin: "900px 0px" }
  );

  await load(placeholders[0], 1);
  statusEl.style.display = "none";
  placeholders.slice(1).forEach((p) => io.observe(p));
}

main().catch((err) => {
  console.error("pyq-viewer: failed to open paper", err);
  fail("Could not open the paper. Check your internet connection and try again.");
});
