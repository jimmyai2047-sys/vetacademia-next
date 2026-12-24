export const metadata = {
  title: "VetAcademia | Subject Syllabus",
  description: "Chapters, notes, and resources for this veterinary subject on VetAcademia.",
};

// ISR: rebuild at most every 15 min instead of rendering on every request
// (keeps page views off the Neon Free compute quota — see access.ts).
export const revalidate = 900;

// Without generateStaticParams Next ignores `revalidate` for dynamic-param
// routes — empty array = generate each path on first visit, then cache it
// (next docs: "All paths at runtime"). No build-time prerendering cost.
export async function generateStaticParams() {
  return [];
}

import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import { slugify } from "@/lib/exam-subjects";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ArrowLeft, ArrowRight, BookOpen, FileText, Clock, Hash, Timer, FlaskConical, BookMarked } from "lucide-react";
import ChapterResources from "@/components/chapter-resources";
import { getSignedUrl } from "@/lib/blob";
import { getSubjectImage } from "@/lib/subject-images";
import { getCourseImage } from "@/lib/course-images";
import { getPublicAccess } from "@/lib/access";
import { programmeNameToSlug } from "@/lib/programme";
import EnrollCta from "@/components/enroll-cta";
import CurriculumSidebar from "@/components/curriculum-sidebar";
import { getCurriculumSidebar } from "@/lib/curriculum-sidebar";
import PyqSection from "@/components/pyq-section";



// The [subject] segment is the Subject id in every internal link, but typed,
// bookmarked and shared URLs use the readable form (/syllabus/bvsc/
// veterinary-microbiology) or the subject code (/syllabus/bvsc/BVSC-VMI-201).
// Resolve those to the canonical id so they redirect instead of 404ing.
// Subject has no slug column, so match the slugified name inside the programme
// the URL names (name collisions across programmes — e.g. Veterinary
// Microbiology in bvsc/mvsc/phd — are excluded by the programme filter).
async function subjectIdBySlugOrCode(progSlug: string, segment: string): Promise<string | null> {
  const needle = segment.trim().toLowerCase();
  if (!needle) return null;
  const programmes = await prisma.programme.findMany({ select: { id: true, name: true } });
  const programmeIds = programmes
    .filter((p) => programmeNameToSlug(p.name) === progSlug)
    .map((p) => p.id);
  if (!programmeIds.length) return null;
  const subjects = await prisma.subject.findMany({
    where: { programmeId: { in: programmeIds } },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, code: true },
  });
  const hit = subjects.find(
    (s) => slugify(s.name) === needle || (s.code ?? "").toLowerCase() === needle
  );
  return hit?.id ?? null;
}

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ programme: string; subject: string }>;
}) {
  const { programme: progSlug, subject: subjectId } = await params;

  const subject = await unstable_cache(
    () =>
      prisma.subject.findFirst({
        where: { id: subjectId },
        include: {
          programme: { select: { id: true, name: true, fullName: true } },
          chapters: {
            where: { status: "PUBLISHED" },
            // tie-break: several chapters can share a unit (e.g. the 18 chapters
            // of BVSC-VPH-101 Unit 1) — title keeps their order deterministic.
            orderBy: [{ unitNumber: "asc" }, { title: "asc" }],
            select: {
              id: true,
              title: true,
              type: true,
              unitNumber: true,
              courseCode: true,
              creditHours: true,
              isDemo: true,
              tags: true,
              chapterContents: { orderBy: { createdAt: "desc" } },
            },
          },
        },
      }),
    ["syllabus-subject", subjectId],
    { revalidate: 120 }
  )();

  if (!subject) {
    // Readable URL → canonical id URL (308). Falls through to notFound() when
    // the segment matches no subject in this programme.
    const canonicalId = await subjectIdBySlugOrCode(progSlug, subjectId);
    if (canonicalId) permanentRedirect(`/syllabus/${progSlug}/${canonicalId}`);
    notFound();
  }

  if (programmeNameToSlug(subject.programme.name) !== progSlug) notFound();

  // Previous Year Papers for this subject (uploaded by scripts/upload-ahdp-pyq.mjs).
  const pyqRows = await unstable_cache(
    () =>
      prisma.studyMaterial.findMany({
        where: {
          subjectId: subject.id,
          type: "PYQ",
          isPublic: true,
          url: { not: null },
        },
        orderBy: [{ year: "desc" }, { createdAt: "asc" }],
        select: { id: true, title: true, year: true, url: true },
      }),
    ["subject-pyq", subject.id],
    { revalidate: 120 }
  )();
  const pyqs = pyqRows.flatMap((p) =>
    p.url ? [{ id: p.id, title: p.title, year: p.year, url: p.url }] : []
  );

  // Session-free access (Step A match-all, see access.ts) — a real session
  // read would touch cookies, force this route dynamic, and put every page
  // view back on the Neon compute quota.
  const access = getPublicAccess();
  const programmeOwned = access.programmeSlugs.has(progSlug);
  const yearOwned =
    (progSlug === "bvsc" || progSlug === "ahdp") && subject.year
      ? access.ownedYearScopes.has(`${progSlug}:${subject.year}`)
      : false;
  const subjectOwned = access.ownedSubjectIds.has(subject.id);
  const hasAccess = programmeOwned || yearOwned || subjectOwned || access.isAdmin;

  // Resolve the plan to purchase when locked.
  let purchasePlanSlug: string = progSlug;
  let purchaseViaCheckout = false;
  if (!hasAccess) {
    if (progSlug === "bvsc" || progSlug === "ahdp") {
      if (subject.year) {
        // Deterministic pick: listed first, then base (lifetime) slug — never
        // an arbitrary duration variant (mirrors the programme page rule).
        const plan = await prisma.plan.findFirst({
          where: { programmeSlug: progSlug, year: subject.year },
          orderBy: [{ isListed: "desc" }, { slug: "asc" }],
        });
        if (plan) {
          purchasePlanSlug = plan.slug;
          purchaseViaCheckout = true;
        }
      }
    } else if (progSlug === "mvsc" || progSlug === "phd") {
      const plan = await prisma.plan.findFirst({
        where: { subjectId: subject.id },
        orderBy: [{ isListed: "desc" }, { slug: "asc" }],
      });
      if (plan) {
        purchasePlanSlug = plan.slug;
        purchaseViaCheckout = true;
      }
    }
  }

  const hasCourses = subject.chapters.some((ch) => ch.courseCode);

  // Semester-aware grouping: chapters tagged sem-1 / sem-2 (the AHDP extension
  // book) render under "Semester I / II" headings inside Theory and Practical;
  // any subject without semester tags behaves exactly as before (one flat list).
  const SEM_LABELS: Record<string, string> = { "sem-1": "Semester I", "sem-2": "Semester II" };
  const semOf = (chapter: { tags: string[] }) => chapter.tags.find((t) => t in SEM_LABELS) ?? null;

  const groupByUnit = (chapters: typeof subject.chapters) =>
    chapters.reduce(
      (acc, chapter) => {
        const key = `Unit ${chapter.unitNumber}`;
        if (!acc[key]) acc[key] = [];
        acc[key].push(chapter);
        return acc;
      },
      {} as Record<string, typeof subject.chapters>
    );

  /** [{ label: "Semester I", units: {...} }, …] — one unlabelled bucket when no tags. */
  const groupBySemester = (chapters: typeof subject.chapters) => {
    const sems = new Set(chapters.map(semOf).filter(Boolean));
    if (sems.size === 0) return [{ label: null as string | null, units: groupByUnit(chapters) }];
    const buckets: { label: string | null; units: Record<string, typeof subject.chapters> }[] = [];
    for (const key of Object.keys(SEM_LABELS).sort()) {
      const list = chapters.filter((c) => semOf(c) === key);
      if (list.length) buckets.push({ label: SEM_LABELS[key], units: groupByUnit(list) });
    }
    const rest = chapters.filter((c) => !semOf(c));
    if (rest.length) buckets.push({ label: null, units: groupByUnit(rest) });
    return buckets;
  };

  const theoryChapters = subject.chapters.filter((c) => c.type !== "PRACTICAL");
  const practicalChapters = subject.chapters.filter((c) => c.type === "PRACTICAL");

  const theoryGrouped = groupBySemester(theoryChapters);
  const practicalGrouped = groupBySemester(practicalChapters);

  const signedContents = new Map<string, (typeof subject.chapters)[number]["chapterContents"]>();
  await Promise.all(
    subject.chapters.map(async (ch) => {
      signedContents.set(
        ch.id,
        await Promise.all(
          ch.chapterContents.map(async (c) => ({
            ...c,
            url: await getSignedUrl(c.url),
          }))
        )
      );
    })
  );

  // Hierarchical curriculum sidebar — programme → subjects → chapters.
  const curriculum = await getCurriculumSidebar({
    programmeId: subject.programme.id,
    programmeSlug: progSlug,
    activeSubjectId: subject.id,
  });

  // Course structured data — mirrors the header and course list on this page.
  const canonicalUrl = `https://vetacademia.in/syllabus/${progSlug}/${subject.id}`;
  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    "@id": canonicalUrl,
    url: canonicalUrl,
    name: subject.name,
    description:
      subject.description ||
      `${subject.name} — ${subject.chapters.length} course${
        subject.chapters.length === 1 ? "" : "s"
      } in ${subject.programme.name} on VetAcademia.`,
    inLanguage: "en",
    provider: { "@id": "https://vetacademia.in/#organization" },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
  };

  return (
    <div className="min-h-screen flex">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
      />
      {/* Sidebar */}
      <CurriculumSidebar data={curriculum} activeSubjectId={subject.id} />

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <div className="container mx-auto px-4 py-4">
          {/* Hero banner */}
          <div className="relative h-36 w-full overflow-hidden rounded-[1.5rem] border border-primary/10 shadow-xl mb-4">
            <Image
              src={getSubjectImage(subject.name)}
              alt={subject.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c4a6e]/80 via-black/30 to-transparent" />
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-[#d4a843] to-primary opacity-80" />
          </div>

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <Link href="/syllabus" className="hover:text-primary">Syllabus</Link>
            <span>/</span>
            <Link href={`/syllabus/${progSlug}`} className="hover:text-primary">
              {subject.programme.name}
            </Link>
            <span>/</span>
            <span className="text-foreground">{subject.name}</span>
          </div>

          {/* Header */}
          <div className="mb-5">
            <Link
              href={`/syllabus/${progSlug}`}
              className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary hover:text-white transition-colors mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to {subject.programme.name}
            </Link>
            <h1 className="text-3xl font-bold mb-2 tracking-tight">{subject.name}</h1>
            <div className="h-1 w-16 rounded-full bg-gradient-to-r from-primary to-[#d4a843]" />
            {subject.description && (
              <p className="text-muted-foreground max-w-3xl">{subject.description}</p>
            )}
            <div className="flex items-center gap-4 mt-4 flex-wrap">
              {subject.code && (
                <Badge variant="secondary" className="gap-1">
                  <BookOpen className="h-3 w-3" />
                  {subject.code}
                </Badge>
              )}
              {subject.year && <Badge variant="secondary">{subject.year}</Badge>}
              {subject.semester && <Badge variant="outline">{subject.semester}</Badge>}
              {subject.paper && <Badge variant="outline">{subject.paper}</Badge>}
              <Badge variant="secondary" className="gap-1">
                <FileText className="h-3 w-3" />
                {hasCourses
                  ? `${subject.chapters.length} ${subject.chapters.length === 1 ? "Course" : "Courses"}`
                  : `${theoryChapters.length} Theory + ${practicalChapters.length} Practical`
                }
              </Badge>
              {!hasCourses && (
                <Badge variant="secondary" className="gap-1">
                  <Clock className="h-3 w-3" />
                  {subject.chapters.length} {subject.chapters.length === 1 ? "Chapter" : "Chapters"}
                </Badge>
              )}
            </div>
          </div>

      {/* Content */}
      <Tabs defaultValue="syllabus" className="space-y-6">
        <TabsList>
          <TabsTrigger value="syllabus">Syllabus</TabsTrigger>
          {pyqs.length > 0 && (
            <TabsTrigger value="pyq" className="gap-1.5">
              Previous Year Papers
              <Badge variant="secondary" className="px-1.5 py-0">
                {pyqs.length}
              </Badge>
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="syllabus" className="space-y-6">
          {hasAccess ? (
            <>
              {hasCourses ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subject.chapters.map((course, index) => (
                <Link key={course.id} href={`/syllabus/${progSlug}/${subject.id}/${course.id}`}>
                  <Card className="va-card-hover overflow-hidden rounded-[1.5rem] border border-primary/5 bg-white shadow-sm hover:shadow-xl transition-all duration-300 group cursor-pointer">
                    <div className="relative h-32 overflow-hidden bg-gradient-to-br from-primary via-[#0284c7] to-[#0c4a6e]">
                      {getCourseImage(course.courseCode, course.title) ? (
                        <>
                          <Image
                            src={getCourseImage(course.courseCode, course.title)!}
                            alt={course.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 400px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0c4a6e]/70 via-black/10 to-transparent" />
                        </>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Hash className="h-10 w-10 text-white/30" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3">
                        <Badge className="bg-white/20 text-white border-white/30 text-xs font-mono">
                          {course.courseCode}
                        </Badge>
                      </div>
                      <div className="absolute bottom-3 right-3">
                        <Badge className="bg-white/20 text-white border-white/30 text-xs">
                          {course.creditHours} Credits
                        </Badge>
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <CardTitle className="text-sm group-hover:text-primary transition-colors leading-tight mb-2">
                        {course.title}
                      </CardTitle>
                      {course.isDemo && (
                        <Badge className="bg-emerald-600 hover:bg-emerald-600 mt-1">Free Preview</Badge>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        {course.creditHours && course.creditHours.includes("+") && parseInt(course.creditHours.split("+")[0], 10) > 0 && (
                          <Badge variant="outline" className="text-[10px] gap-1 text-[#0284c7] border-[#0284c7]/30">
                            <BookOpen className="h-3 w-3" /> Theory
                          </Badge>
                        )}
                        {course.creditHours && course.creditHours.includes("+") && parseInt(course.creditHours.split("+")[1], 10) > 0 && (
                          <Badge variant="outline" className="text-[10px] gap-1 text-[#8a6d1b] border-[#d4a843]/40">
                            <FlaskConical className="h-3 w-3" /> Practical
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <>
                {/* Theory Section */}
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-[#0284c7]/10 flex items-center justify-center">
                    <BookOpen className="h-4 w-4 text-[#0284c7] dark:text-[#38bdf8]" />
                  </div>
                  <h2 className="text-xl font-bold">Theory</h2>
                  <Badge variant="secondary">{theoryChapters.length}</Badge>
                </div>
                {theoryGrouped.length > 0 ? (
                  theoryGrouped.map((bucket) => (
                    <div key={bucket.label ?? "all-units"}>
                      {bucket.label && (
                        <div className="flex items-center gap-3 mb-3">
                          <span className="text-sm font-extrabold text-[#0284c7] dark:text-[#38bdf8] whitespace-nowrap">{bucket.label}</span>
                          <div className="h-px flex-1 bg-gradient-to-r from-[#0284c7]/40 to-transparent" />
                        </div>
                      )}
                      {Object.entries(bucket.units).map(([unit, chapters]) => (
                      <div key={unit} className="va-card-hover border border-primary/10 rounded-[1.5rem] overflow-hidden mb-4 shadow-sm bg-white dark:text-[#101921]">
                      <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4 py-2.5 border-b border-primary/10">
                        <h3 className="text-base font-bold flex items-center gap-2.5">
                          <Badge variant="outline" className="text-xs font-bold px-2.5 py-0.5 dark:text-[#101921]">{unit}</Badge>
                        </h3>
                      </div>
                      <Accordion className="px-6">
                        {chapters.map((chapter, index) => (
                          <AccordionItem key={chapter.id} value={chapter.id} id={`chapter-${chapter.id}`} className="scroll-mt-20">
                            <AccordionTrigger className="py-3.5 hover:no-underline">
                              <div className="flex items-center gap-3 w-full min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                  {index + 1}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="text-left font-semibold text-[0.95rem] leading-snug block truncate">{chapter.title}</span>
                                  {chapter.isDemo && (
                                    <Badge className="bg-emerald-600 hover:bg-emerald-600 mt-1 text-[10px]">Free Preview</Badge>
                                  )}
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="pb-6 pt-2">
                              <ChapterResources contents={signedContents.get(chapter.id) ?? []} />
                              <Link
                                href={`/reader/${chapter.id}`}
                                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                              >
                                Read full chapter <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </div>
                      ))}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground border rounded-lg">
                    Theory units coming soon
                  </div>
                )}
              </div>

              {/* Practical Section */}
              {practicalChapters.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-[#d4a843]/15 flex items-center justify-center">
                      <FlaskConical className="h-4 w-4 text-[#8a6d1b] dark:text-[#e6c76a]" />
                    </div>
                    <h2 className="text-xl font-bold">Practical</h2>
                    <Badge variant="secondary">{practicalChapters.length}</Badge>
                  </div>
                  {practicalGrouped.length > 0 ? (
                    practicalGrouped.map((bucket) => (
                    <div key={bucket.label ?? "all-units"}>
                      {bucket.label && (
                        <div className="flex items-center gap-3 mb-3">
                          <span className="text-sm font-extrabold text-[#8a6d1b] dark:text-[#e6c76a] whitespace-nowrap">{bucket.label}</span>
                          <div className="h-px flex-1 bg-gradient-to-r from-[#d4a843]/50 to-transparent" />
                        </div>
                      )}
                      {Object.entries(bucket.units).map(([unit, chapters]) => (
                      <div key={unit} className="va-card-hover border border-primary/10 rounded-[1.5rem] overflow-hidden mb-4 shadow-sm bg-white dark:text-[#101921]">
                        <div className="bg-gradient-to-r from-[#d4a843]/10 via-primary/5 to-transparent px-6 py-3 border-b border-primary/10">
                          <h3 className="text-base font-semibold flex items-center gap-2">
                            <Badge variant="outline" className="dark:text-[#101921]">{unit}</Badge>
                          </h3>
                        </div>
                        <Accordion className="px-6">
                          {chapters.map((chapter, index) => (
                            <AccordionItem key={chapter.id} value={chapter.id} id={`chapter-${chapter.id}`} className="scroll-mt-20">
                              <AccordionTrigger className="py-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                                    {index + 1}
                                  </div>
                                  <span className="text-left">{chapter.title}</span>
                                  {chapter.isDemo && (
                                    <Badge className="bg-emerald-600 hover:bg-emerald-600 text-[10px]">Free</Badge>
                                  )}
                                </div>
                              </AccordionTrigger>
                              <AccordionContent className="pb-4">
                                <ChapterResources contents={signedContents.get(chapter.id) ?? []} />
                                <Link
                                  href={`/reader/${chapter.id}`}
                                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                                >
                                  Read full chapter <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                        </Accordion>
                      </div>
                      ))}
                    </div>
                  ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground border rounded-lg">
                      Practical units coming soon
                    </div>
                  )}
                </div>
              )}
            </>
          )}
          {subject.chapters.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No courses available yet</p>
            </div>
          )}
          </>
          ) : (
            <>
              {subject.chapters.some((c) => c.isDemo) && (
                <div className="mb-6 rounded-[1.5rem] border border-[#0c4a6e]/15 bg-gradient-to-br from-[#0c4a6e]/[0.04] via-white to-white p-4 md:p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge className="bg-emerald-600 hover:bg-emerald-600 rounded-full">Free Preview</Badge>
                    <h2 className="text-base font-bold">Try a chapter free — no enrollment needed</h2>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    These chapters are open to everyone. Unlock the full subject for the rest.
                  </p>
                  <div className="grid md:grid-cols-2 gap-3">
                    {subject.chapters
                      .filter((c) => c.isDemo)
                      .map((c) => (
                        <Link
                          key={c.id}
                          href={`/reader/${c.id}`}
                          className="group flex items-center gap-3 rounded-xl border border-primary/10 bg-white p-3 hover:border-[#0c4a6e]/40 hover:shadow-md transition-all"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0c4a6e]/10 text-[#0c4a6e] font-bold text-sm">
                            <BookOpen className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold group-hover:text-primary">
                              {c.title}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {c.courseCode ? `${c.courseCode} · ` : ""}Unit {c.unitNumber} · Free
                            </span>
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                        </Link>
                      ))}
                  </div>
                </div>
              )}
              <EnrollCta
                planSlug={purchasePlanSlug}
                title={purchaseViaCheckout ? "Unlock this content" : "Enroll to access syllabus"}
                message={
                  purchaseViaCheckout
                    ? `Buy ${
                        progSlug === "bvsc" || progSlug === "ahdp"
                          ? `${subject.programme.name} ${subject.year}`
                          : subject.name
                      } to unlock chapters, notes and study material.`
                    : `Enroll in ${subject.programme.name} to unlock chapters, notes and study material.`
                }
                to={purchaseViaCheckout ? "checkout" : "pricing"}
              />
            </>
          )}
        </TabsContent>
        {pyqs.length > 0 && (
          <TabsContent value="pyq">
            <PyqSection papers={pyqs} />
          </TabsContent>
        )}
      </Tabs>
        </div>
      </div>
    </div>
  );
}

