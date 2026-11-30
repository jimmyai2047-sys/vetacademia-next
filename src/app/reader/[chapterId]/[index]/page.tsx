import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { prepareChapterHtml } from "@/lib/chapter-images";
import { getAccess } from "@/lib/access";
import { getSignedUrl } from "@/lib/blob";
import { programmeNameToSlug } from "@/lib/programme";
import { matchChapterMockTests, chapterNoFromMockTitle } from "@/lib/chapter-mock-tests";
import { getCurriculumSidebar } from "@/lib/curriculum-sidebar";
import ReaderPage from "../reader-page";

export const metadata = {
  title: "VetAcademia | Lecture",
};

export default async function LectureRoute({
  params,
}: {
  params: Promise<{ chapterId: string; index: string }>;
}) {
  const { chapterId, index: indexStr } = await params;
  const index = parseInt(indexStr, 10);

  if (isNaN(index) || index < 0) notFound();

  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: {
      subject: {
        select: {
          name: true,
          code: true,
          year: true,
          programme: { select: { id: true, name: true } },
        },
      },
      chapterContents: true,
      sections: { orderBy: { order: "asc" } },
    },
  });

  if (!chapter) notFound();
  if (chapter.sections.length === 0) notFound();
  if (index >= chapter.sections.length) notFound();

  // Per-user watermark label for the protected reader (guests get a generic one).
  const wmUser = (await getServerSession(authOptions))?.user;
  const watermarkLabel = wmUser
    ? `${wmUser.name?.trim() || "Learner"}${wmUser.id ? ` · VA-${wmUser.id.slice(-6)}` : ""}`
    : "Guest Reader · VetAcademia";

  const access = await getAccess();
  // Editorial workflow: unpublished chapters are not served to learners.
  if (chapter.status !== "PUBLISHED" && !access.isAdmin) notFound();
  const programmeSlug = programmeNameToSlug(chapter.subject.programme.name);
  const programmeOwned = access.programmeSlugs.has(programmeSlug);
  const yearOwned =
    (programmeSlug === "bvsc" || programmeSlug === "ahdp") && chapter.subject.year
      ? access.ownedYearScopes.has(`${programmeSlug}:${chapter.subject.year}`)
      : false;
  const subjectOwned = access.ownedSubjectIds.has(chapter.subjectId);
  const hasAccess =
    chapter.isDemo || programmeOwned || yearOwned || subjectOwned || access.isAdmin;

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#edf6fd] px-4">
        <div className="va-glass text-center p-8 rounded-[1.5rem] border border-primary/10 shadow-xl max-w-md w-full">
          <h1 className="text-2xl font-bold mb-4 tracking-tight">Content Locked</h1>
          <div className="va-divider-dots my-4 mx-auto max-w-[120px]"><span /></div>
          <p className="text-muted-foreground mb-6">
            Enrollment is required to view this chapter.
          </p>
          <a
            href={`/syllabus/${programmeSlug}/${chapter.subjectId}`}
            className="underline text-primary font-medium"
          >
            ← Back to Syllabus
          </a>
        </div>
      </div>
    );
  }

  const signedHtml = await prepareChapterHtml(chapter.content);

  // Hierarchical curriculum sidebar — programme → subjects → chapters
  // (sections of this chapter are attached for the lecture list).
  const curriculum = await getCurriculumSidebar({
    programmeId: chapter.subject.programme.id,
    programmeSlug,
    activeSubjectId: chapter.subjectId,
    activeChapterId: chapter.id,
  });

  // One mock test per chapter, shown at the end of that chapter in the reader.
  // Prefix = course code (VMC-style) or, when absent (AHDP books), the subject
  // code — see /reader/[chapterId]/page.tsx for the same logic.
  const mockPrefix = chapter.courseCode ?? chapter.subject.code;
  const courseMockTests =
    hasAccess && mockPrefix
      ? await prisma.mockTest.findMany({
          where: {
            subjectId: chapter.subjectId,
            title: { startsWith: mockPrefix },
          },
          select: { id: true, title: true, duration: true, totalMarks: true },
          orderBy: { title: "asc" },
        })
      : [];
  const chapterMockTests = matchChapterMockTests(
    courseMockTests,
    chapter.sections.map((s) => s.title)
  );

  // This chapter's own test — matched by the chapter number in its tags
  // ("ch-07" for theory chapters of the AHDP extension book).
  const chTag = (chapter.tags ?? []).map((t: string) => t.match(/^ch-(\d+)$/i)).find(Boolean);
  const chapterMockTest = chTag
    ? courseMockTests.find(
        (t) => chapterNoFromMockTitle(t.title) === Number(chTag[1])
      ) ?? null
    : null;

  const preparedSections = await Promise.all(
    chapter.sections.map(async (s) => ({
      id: s.id,
      title: s.title,
      html: await prepareChapterHtml(s.content),
    }))
  );

  const chapterResources = await Promise.all(
    chapter.chapterContents.map(async (c: any) => ({
      ...c,
      url: await getSignedUrl(c.url),
    }))
  );

  const studyMats = await prisma.studyMaterial.findMany({
    where: { chapterId: chapter.id },
    select: {
      id: true,
      title: true,
      url: true,
      fileType: true,
      fileName: true,
    },
  });
  const studyResources = await Promise.all(
    studyMats
      .filter((m: any) => m.url)
      .map(async (m: any) => ({
        id: m.id,
        title: m.title,
        url: await getSignedUrl(m.url),
        fileType: m.fileType,
        fileName: m.fileName || m.title,
        size: null,
      }))
  );

  const resources = [...chapterResources, ...studyResources];

  return (
    <ReaderPage
      title={chapter.title}
      subjectName={chapter.subject.name}
      programmeName={chapter.subject.programme.name}
      programmeSlug={programmeSlug}
      subjectId={chapter.subjectId}
      chapterId={chapter.id}
      author={chapter.author}
      reviewer={chapter.reviewer}
      html={signedHtml}
      sections={preparedSections}
      resources={resources}
      activeSectionIndex={index}
      chapterMockTests={chapterMockTests}
      chapterMockTest={chapterMockTest}
      watermarkLabel={watermarkLabel}
      curriculum={curriculum}
    />
  );
}
