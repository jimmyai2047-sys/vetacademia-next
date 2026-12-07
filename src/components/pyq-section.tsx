"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, ShieldCheck, ChevronDown } from "lucide-react";

export interface PyqPaper {
  id: string;
  title: string;
  year: number | null;
  url: string;
}

// Bump together with VERSION in scripts/upload-pyq-viewer.mjs.
const VIEWER_VERSION = "v1";

/** URL of the CDN-hosted PDF.js viewer for a paper. */
function viewerSrcFor(pdfUrl: string): string {
  const origin = new URL(pdfUrl).origin;
  return `${origin}/pyq-viewer/${VIEWER_VERSION}/index.html?src=${encodeURIComponent(pdfUrl)}`;
}

/**
 * "Previous Year Papers" tab on a subject page.
 *
 * View-only by design: the list renders <button>s (never <a download>), and
 * the paper opens inside an iframe pointing at the CDN-hosted PDF.js viewer
 * (scripts/pyq-viewer/), which draws pages as canvas — no toolbar, no
 * download/print affordance, no selectable text — while the site-wide Step
 * B/C protections (copy/cut/context-menu blocked, user-select: none) cover
 * everything around the viewer.
 */
export default function PyqSection({ papers }: { papers: PyqPaper[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);

  // The viewer renders after the whole year list, so opening a paper used to
  // happen off-screen — the click looked like nothing happened. Scroll the
  // viewer into view as soon as a paper is opened.
  useEffect(() => {
    if (openId) {
      viewerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [openId]);

  if (papers.length === 0) return null;

  // Group by year, newest first; papers without a year sink to the bottom.
  const byYear = new Map<number | null, PyqPaper[]>();
  for (const p of papers) {
    const key = p.year ?? null;
    byYear.set(key, [...(byYear.get(key) ?? []), p]);
  }
  const years = [...byYear.keys()].sort((a, b) => (b ?? 0) - (a ?? 0));

  const open = papers.find((p) => p.id === openId) ?? null;

  return (
    <Card className="rounded-[1.5rem] border border-primary/10 bg-white shadow-sm overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/10">
              <FileText className="h-5 w-5 text-primary" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-lg tracking-tight">
                Previous Year Papers
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> View only —
                download and copy are disabled
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="shrink-0">
            {papers.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {years.map((year) => (
          <div key={year ?? "other"}>
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-gradient-to-r from-primary to-[#0284c7] text-white border-0">
                {year ?? "Other"}
              </Badge>
              <div className="h-px flex-1 bg-primary/10" />
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {(byYear.get(year) ?? []).map((p) => {
                const isOpen = p.id === openId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : p.id)}
                    aria-expanded={isOpen}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                      isOpen
                        ? "border-primary/40 bg-primary/5 shadow-md"
                        : "border-primary/10 bg-white hover:border-primary/30 hover:shadow-md"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {p.year ? `Question Paper ${p.year}` : p.title}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {isOpen ? "Close viewer" : "Open viewer"}
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {open && (
          <div
            ref={viewerRef}
            className="rounded-[1.5rem] overflow-hidden border border-primary/10 shadow-xl bg-white"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-primary/10 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
              <span className="text-sm font-semibold truncate">{open.title}</span>
              <button
                type="button"
                onClick={() => setOpenId(null)}
                className="text-xs text-muted-foreground hover:text-primary shrink-0"
              >
                Close
              </button>
            </div>
            {/* Android Chrome cannot render PDFs inside <iframe>s (its PDF
                viewer only works in top-level tabs), so the raw PDF iframe
                showed a blank white box on phones. The PDF.js viewer hosted
                on the same CDN host renders pages as canvas on every
                browser — no toolbar, no download/print buttons, no selectable
                text layer. */}
            <div className="relative h-[75vh] min-h-[420px]">
              <iframe
                src={viewerSrcFor(open.url)}
                title={open.title}
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
