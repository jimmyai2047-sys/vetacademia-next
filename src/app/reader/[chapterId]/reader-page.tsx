"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import ChapterReader from "@/components/chapter-reader";
import CurriculumSidebar from "@/components/curriculum-sidebar";
import type { CurriculumSidebarData } from "@/lib/curriculum-sidebar";
import { sanitizeHtml } from "@/lib/sanitize";
import { postProcessContent } from "@/lib/dom-utils";
import dynamic from "next/dynamic";

const ChapterContentViewer = dynamic(
  () => import("@/components/chapter-content-viewer").then((m) => m.default),
  {
    ssr: false,
    loading: () => (
      <div className="text-sm text-muted-foreground">Loading content…</div>
    ),
  }
);
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  List,
  ListChecks,
} from "lucide-react";
import BookmarkButton from "@/components/bookmark-button";
import ContentProtection from "@/components/content-protection";
import type { ChapterMockTest } from "@/lib/chapter-mock-tests";

interface Section {
  id: string;
  title: string;
  html: string;
}

const subscribeNoop = () => () => {};

interface Props {
  title: string;
  subjectName: string;
  programmeName: string;
  programmeSlug: string;
  subjectId: string;
  chapterId: string;
  author?: string | null;
  reviewer?: string | null;
  html: string;
  sections: Section[];
  resources: {
    id: string;
    title: string;
    url: string;
    fileType: string;
    fileName: string;
    size: number | null;
  }[];
  /** null = overview (all sections listed), number = single lecture mode */
  activeSectionIndex: number | null;
  /** One entry per section — the chapter's mock test, or null when none exists. */
  chapterMockTests?: (ChapterMockTest | null)[];
  /** The chapter's own mock test (AHDP books: one test per chapter, not per lecture). */
  chapterMockTest?: ChapterMockTest | null;
  /** Per-user watermark label ("Name · VA-abc123") while the reader is open. */
  watermarkLabel?: string | null;
  /** Hierarchical curriculum tree (programme → subjects → chapters). */
  curriculum?: CurriculumSidebarData;
}

export default function ReaderPage({
  title,
  subjectName,
  programmeName,
  programmeSlug,
  subjectId,
  chapterId,
  author,
  reviewer,
  html,
  sections,
  resources,
  activeSectionIndex,
  chapterMockTests = [],
  chapterMockTest = null,
  watermarkLabel = null,
  curriculum,
}: Props) {
  const [readerOpen, setReaderOpen] = useState(false);
  const hasSections = sections.length > 0;
  const isSingleLecture =
    activeSectionIndex !== null && activeSectionIndex >= 0 && activeSectionIndex < sections.length;

  // DOMPurify has no `window` during SSR (its default export then lacks
  // `.sanitize`), so sanitizing during the server pass crashes it and the
  // lecture HTML never makes it into the SSR output. Gate the (browser-only)
  // sanitize behind a hydration flag: server and first client render stay
  // empty and identical; once hydrated, sanitize runs in render — still in
  // the browser, still before dangerouslySetInnerHTML, and without a flash
  // when navigating lecture to lecture.
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const lectureHtml =
    isHydrated && isSingleLecture && sections[activeSectionIndex!]
      ? sanitizeHtml(sections[activeSectionIndex!].html)
      : "";

  // Same post-processing as ChapterReader/ProtectedHtml: wrap images in
  // <figure> and tables in a scrollable .table-wrap. Without it the raw
  // tables only fit wide desktop screens — on phones they run past the
  // viewport, where html/body overflow-x:hidden clips them off-screen.
  const lectureRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!lectureRef.current) return;
    postProcessContent(lectureRef.current);
  }, [lectureHtml, activeSectionIndex]);

  // In lecture mode the per-section mock shows on its lecture; when the reader
  // has no per-section mapping (AHDP: one test per chapter) the chapter's own
  // test shows at the end of the LAST lecture instead.
  const onLastLecture = isSingleLecture && activeSectionIndex === sections.length - 1;
  const activeMockTest = isSingleLecture
    ? chapterMockTests[activeSectionIndex!] ?? (onLastLecture ? chapterMockTest : null)
    : null;
  const isLSA = true; // All programmes (BVSc/MVSc/PhD) + Exams — copy block + watermark on every chapter

  const renderMockCard = (test: ChapterMockTest) => (
    <div className="mt-10 rounded-2xl border-2 border-primary/30 bg-gradient-to-r from-primary/5 to-[#d4a843]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0c4a6e] text-white shrink-0">
          <ClipboardList className="h-5 w-5" />
        </span>
        <div>
          <p className="font-semibold leading-tight">Chapter Mock Test</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {test.totalMarks ?? 20} MCQs · {test.duration ?? 20} min · check your understanding
          </p>
        </div>
      </div>
      <Link
        href={`/mock-tests/${test.id}`}
        className="px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm text-center hover:bg-primary/90 transition-all active:scale-95 shadow-md shrink-0"
      >
        Start Mock Test →
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#edf6fd] dark:bg-[#0f172a] flex">
      <ContentProtection label={watermarkLabel} />
      {curriculum && (
        <CurriculumSidebar
          data={curriculum}
          activeSubjectId={subjectId}
          activeChapterId={chapterId}
          activeSectionIndex={activeSectionIndex}
        />
      )}
      <div className="flex-1 min-w-0 max-w-[1440px] mx-auto px-4 lg:px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href={`/syllabus/${programmeSlug}/${subjectId}`}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {subjectName} — {programmeName}
          </Link>
          <BookmarkButton
            type="chapter"
            refId={chapterId}
            title={title}
            url={`/reader/${chapterId}`}
            variant="icon"
          />
        </div>

        {/* Title area */}
        <div className="text-center mb-10">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary via-[#0284c7] to-[#0c4a6e] ring-2 ring-[#d4a843]/30 flex items-center justify-center shadow-lg">
            <BookOpen className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-3 tracking-tight">
            {isSingleLecture ? sections[activeSectionIndex!].title : title}
          </h1>
          <div className="va-divider-dots my-4 mx-auto max-w-[120px]"><span /></div>
          <p className="text-muted-foreground mb-2">{subjectName}</p>
          {(author || reviewer) && (
            <p className="text-xs text-muted-foreground">
              {author ? `Authored by ${author}` : null}
              {author && reviewer ? " · " : null}
              {reviewer ? `Reviewed by ${reviewer}` : null}
            </p>
          )}

          {/* Back to chapter overview (only in single lecture mode) */}
          {isSingleLecture && hasSections && (
            <Link
              href={`/reader/${chapterId}`}
              className="inline-flex items-center gap-1.5 mt-4 text-sm text-muted-foreground hover:text-primary"
            >
              <List className="h-4 w-4" />
              All Lectures
            </Link>
          )}

          {!hasSections && (
            <button
              onClick={() => setReaderOpen(true)}
              className="px-8 py-3.5 rounded-xl bg-primary text-white font-bold text-lg hover:bg-primary/90 transition-all active:scale-95 shadow-lg mt-4"
            >
              <BookOpen className="h-5 w-5 inline mr-2" />
              Read Chapter
            </button>
          )}

          <div className="mt-4">
            <Link
              href={`/reader/${chapterId}/practice`}
              className="inline-flex items-center px-8 py-3.5 rounded-xl bg-white border-2 border-primary text-primary font-bold text-lg hover:bg-primary/5 transition-all active:scale-95 shadow-lg"
            >
              <ListChecks className="h-5 w-5 inline mr-2" />
              Practice MCQs
            </Link>
          </div>
        </div>

        {/* ── MODE: Overview (lecture list) ── */}
        {hasSections && !isSingleLecture && (
          <div className="w-full">
            <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
              Lectures ({sections.length})
            </p>
            <div className="space-y-3">
              {sections.map((s, i) => {
                const mock = chapterMockTests[i] ?? null;
                return (
                  <div
                    key={s.id}
                    className="rounded-xl border border-border bg-background overflow-hidden"
                  >
                    <Link
                      href={`/reader/${chapterId}/${i}`}
                      className="flex items-center gap-4 p-4 hover:bg-accent transition-all group"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[#0c4a6e] text-white font-bold shrink-0 group-hover:scale-105 transition-transform shadow-sm">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{s.title}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary shrink-0" />
                    </Link>
                    {mock && (
                      <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-muted/30 px-4 py-2.5">
                        <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                          <ClipboardList className="h-3.5 w-3.5 text-[#0c4a6e] dark:text-[#7dd3fc]" />
                          Mock Test &middot; {mock.totalMarks ?? 20} MCQs &middot;{" "}
                          {mock.duration ?? 20} min
                        </span>
                        <Link
                          href={`/mock-tests/${mock.id}`}
                          className="text-xs font-semibold text-primary hover:underline shrink-0"
                        >
                          Start Test &rarr;
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* End of chapter — the chapter's own mock test (AHDP books) */}
            {chapterMockTest && renderMockCard(chapterMockTest)}

            {/* Resources */}
            {resources.length > 0 && (
              <div className="mt-8 border-t pt-8">
                <ChapterContentViewer
                  htmlContent=""
                  files={resources}
                  chapterTitle={title}
                />
              </div>
            )}
          </div>
        )}

        {/* ── MODE: Single lecture ── */}
        {isSingleLecture && (
          <div className="w-full">
            {/* Lecture content — LSA copy protection + watermark */}
            <div
              ref={lectureRef}
              className={`chapter-content ${isLSA ? "select-none watermark-lsa relative" : ""}`}
              style={isLSA ? { userSelect: "none", WebkitUserSelect: "none" } as React.CSSProperties : undefined}
              onCopy={isLSA ? (e) => e.preventDefault() : undefined}
              onCut={isLSA ? (e) => e.preventDefault() : undefined}
              onContextMenu={isLSA ? (e) => e.preventDefault() : undefined}
              onDragStart={isLSA ? (e: React.DragEvent) => e.preventDefault() : undefined}
              dangerouslySetInnerHTML={{
                __html: lectureHtml,
              }}
            />

            {/* End of chapter — mock test for this chapter */}
            {activeMockTest && renderMockCard(activeMockTest)}

            {/* Prev / Next navigation */}
            <div className="mt-12 flex flex-col sm:flex-row gap-4">
              {activeSectionIndex! > 0 ? (
                <Link
                  href={`/reader/${chapterId}/${activeSectionIndex! - 1}`}
                  className="flex-1 flex items-center gap-3 rounded-xl border border-border bg-background p-5 hover:bg-accent hover:border-primary/40 transition-all group"
                >
                  <ChevronLeft className="h-6 w-6 text-muted-foreground group-hover:text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground mb-0.5">
                      Lecture {activeSectionIndex}
                    </p>
                    <p className="font-semibold truncate">
                      {sections[activeSectionIndex! - 1].title}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex-1" />
              )}

              {activeSectionIndex! < sections.length - 1 ? (
                <Link
                  href={`/reader/${chapterId}/${activeSectionIndex! + 1}`}
                  className="flex-1 flex items-center justify-end gap-3 rounded-xl border border-border bg-background p-5 hover:bg-accent hover:border-primary/40 transition-all group text-right"
                >
                  <div className="min-w-0 text-right">
                    <p className="text-xs text-muted-foreground mb-0.5">
                      Lecture {activeSectionIndex! + 2}
                    </p>
                    <p className="font-semibold truncate">
                      {sections[activeSectionIndex! + 1].title}
                    </p>
                  </div>
                  <ChevronRight className="h-6 w-6 text-muted-foreground group-hover:text-primary shrink-0" />
                </Link>
              ) : (
                <div className="flex-1 rounded-xl bg-gradient-to-r from-primary to-[#0c4a6e] text-white p-5 text-center shadow-lg">
                  <p className="text-white text-sm mb-1">
                    All Lectures Complete!
                  </p>
                  <p className="text-xs text-[#d4a843]/90">
                    Chapter khatam hua
                  </p>
                </div>
              )}
            </div>

            {/* Resources */}
            {resources.length > 0 && (
              <div className="mt-8 border-t pt-8">
                <ChapterContentViewer
                  htmlContent=""
                  files={resources}
                  chapterTitle={title}
                />
              </div>
            )}
          </div>
        )}

        {/* ── Legacy single-content view (no sections) ── */}
        {!hasSections && (
          <div className="mt-8">
            <ChapterContentViewer
              htmlContent={html}
              files={resources}
              chapterTitle={title}
            />
          </div>
        )}
        {/* Chapter mock for LEGACY chapters only (no sections → neither the
            overview card above nor the last-lecture card renders). Sectioned
            chapters already show it once at line 270 (overview) or 302
            (end of the last lecture) — rendering it here too duplicated it. */}
        {!hasSections && chapterMockTest && renderMockCard(chapterMockTest)}
      </div>

      {/* Kindle Reader (legacy content only) */}
        {readerOpen && (
          <ChapterReader
            title={title}
            html={html}
            isLSA={isLSA}
            onClose={() => setReaderOpen(false)}
          />
        )}


    </div>
  );
}
