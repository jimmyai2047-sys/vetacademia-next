import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { toMediaUrl } from "@/lib/blob";
import { DIPLOMA_TRACKS } from "@/lib/diplomas";
import { getPublishedExpertCount, expertCountLabel, EXPERT_COUNT_SOURCE_NOTE } from "@/lib/expert-stats";
import { decorateLiveClasses } from "@/lib/live-class-status";
import { EXAM_LABELS, dayParts, formatTime, type HomeEvent } from "@/lib/events";
import { GALLERY_PHOTO_COUNT } from "@/lib/gallery";
import HomePageClient from "@/components/home-page-client";

export const metadata = {
  title: "VetAcademia — Vet Exam Prep: LSA, AHDP, VO, ICAR",
  description:
    "Veterinary exam preparation for every Indian state — LSA & paravet syllabi, diploma mock tests with rank analytics, B.V.Sc & A.H., M.V.Sc, Ph.D, Veterinary Officer, ICAR-JRF/SRF, NET and ARS. Starting from ₹499.",
  alternates: { canonical: "https://www.vetacademia.in" },
  openGraph: {
    title: "VetAcademia — Veterinary Exam Preparation Across India",
    description:
      "Structured courses, 500+ mock tests with rank analytics, PYQs, flashcards and expert guidance for veterinary students across India.",
    type: "website",
    images: [
      {
        url: "https://www.vetacademia.in/images/hero-vet-v2.webp",
        width: 1200,
        height: 800,
        alt: "Veterinarian caring for cattle — VetAcademia",
      },
    ],
  },
};

// ISR, not force-dynamic: the homepage reads no session/cookies/headers, so
// every visit was paying for a full serverless render + React SSR. Serving a
// cached render for 10 minutes is what keeps Fluid Active CPU inside the Hobby
// allowance. Data underneath is already wrapped in unstable_cache.
export const revalidate = 600;

const programmes = [
  {
    name: "B.V.Sc & A.H.",
    fullName: "Bachelor of Veterinary Science & Animal Husbandry",
    description:
      "Professional undergraduate degree (VCI MSVE-2016 pattern) with a mandatory internship year",
    duration: "5½ Years • VCI Pattern",
    icon: "GraduationCap",
    href: "/syllabus/bvsc",
    image: "/images/bvsc.webp",
    color: "bg-[#0c4a6e]",
  },
  {
    name: "M.V.Sc",
    fullName: "Master of Veterinary Science",
    description: "Postgraduate specialisation, typically completed in two years",
    duration: "2 Years • Semester System",
    icon: "FlaskConical",
    href: "/syllabus/mvsc",
    image: "/images/mvsc.webp",
    color: "bg-[#0e7490]",
  },
  {
    name: "Ph.D",
    fullName: "Doctor of Philosophy in Veterinary Science",
    description: "Doctoral research programme guided by your university's rules",
    duration: "As per University Regulations",
    icon: "Stethoscope",
    href: "/syllabus/phd",
    image: "/images/phd.webp",
    color: "bg-[#b8862b]",
  },
];

const FALLBACK_TESTIMONIALS = [
  {
    id: "fallback-1",
    name: "Rohitash Gurjar",
    exam: "Livestock Assistant — State PSC, Selected 2024",
    programme: "Animal Husbandry Diploma",
    quote:
      "Diploma mock tests with rank analytics showed exactly where I stood. Revised the weak chapters twice and cleared LSA in my first attempt.",
    rating: 5,
  },
  {
    id: "fallback-2",
    name: "Sunita Choudhary",
    exam: "Veterinary Officer — State PSC, Selected 2023",
    programme: "B.V.Sc & A.H.",
    quote:
      "Syllabus-mapped notes plus PYQs saved me months. The expert doubt sessions before mains made the difference.",
    rating: 5,
  },
  {
    id: "fallback-3",
    name: "Amit Verma",
    exam: "ICAR-JRF — AIR 47",
    programme: "M.V.Sc entrance",
    quote:
      "Flashcards and adaptive retests for my weak units pushed my score from 380 to 470+ in eight weeks.",
    rating: 4.8,
  },
];

const getHomeStats = unstable_cache(
  async () => {
    try {
      const [users, subjects, programmesCount, expertProfiles] = await Promise.all([
        prisma.user.count().catch(() => 10000),
        prisma.subject.count().catch(() => 100),
        prisma.programme.count().catch(() => 4),
        getPublishedExpertCount(),
      ]);
      return {
        programmes: String(programmesCount || 4),
        subjects: subjects > 100 ? `${subjects}+` : "100+",
        students: users > 1000 ? `${Math.floor(users / 1000)}K+` : "10K+",
        experts: expertCountLabel(expertProfiles),
      };
    } catch {
      return { programmes: "4", subjects: "100+", students: "10K+", experts: "Verified" };
    }
  },
  ["home-stats"],
  { revalidate: 120 }
);

const getHomeTestimonials = unstable_cache(
  async () => {
    try {
      return await prisma.testimonial.findMany({
        where: { isApproved: true },
        orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
        take: 3,
        select: { id: true, name: true, exam: true, programme: true, quote: true, rating: true },
      });
    } catch {
      return [];
    }
  },
  ["home-testimonials"],
  { revalidate: 120 }
);

// Real average rating from approved testimonials — the homepage previously
// hardcoded 4.8 while /testimonials computed the true average (4.9), so the
// two pages disagreed. Fallback matches the testimonials page's fallback.
const getHomeRating = unstable_cache(
  async () => {
    try {
      const r = await prisma.testimonial.aggregate({
        where: { isApproved: true },
        _avg: { rating: true },
        _count: true,
      });
      return {
        avg: r._count > 0 && r._avg.rating != null ? r._avg.rating.toFixed(1) : "4.8",
        count: r._count,
      };
    } catch {
      return { avg: "4.8", count: 0 };
    }
  },
  ["home-rating"],
  { revalidate: 3600 }
);

const getHomePosts = unstable_cache(
  async () => {
    try {
      return await prisma.blogPost.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: "desc" },
        take: 8,
        select: {
          id: true,
          title: true,
          slug: true,
          author: true,
          tags: true,
          publishedAt: true,
          coverImageUrl: true,
        },
      });
    } catch {
      return [];
    }
  },
  ["home-posts"],
  { revalidate: 120 }
);

// Newest timestamp across ALL content tables — powers the home "Last updated"
// line. Deriving it from blog posts alone went stale (23 Aug 2026) while
// courses, subjects, mocks and books kept shipping. DB-backed uploads move it
// automatically; code-only changes (static images, labels) bump the manual
// override via scripts/bump-last-updated.mjs (Setting.site_last_updated).
const getHomeLastUpdated = unstable_cache(
  async () => {
    try {
      const [setting, blog, subject, chapter, revision, material, mock, book, exam] =
        await Promise.all([
          prisma.setting.findUnique({
            where: { key: "site_last_updated" },
            select: { updatedAt: true },
          }),
          prisma.blogPost.findFirst({
            where: { isPublished: true },
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
          }),
          prisma.subject.findFirst({
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
          }),
          prisma.chapter.findFirst({
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
          }),
          prisma.chapterRevision.findFirst({
            orderBy: { createdAt: "desc" },
            select: { createdAt: true },
          }),
          prisma.studyMaterial.findFirst({
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
          }),
          prisma.mockTest.findFirst({
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
          }),
          prisma.book.findFirst({
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
          }),
          prisma.examMaterial.findFirst({
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
          }),
        ]);
      // unstable_cache hands rows back JSON-serialised, so timestamps can be
      // strings rather than Dates — normalise either way.
      const raw: (Date | string | null | undefined)[] = [
        setting?.updatedAt,
        blog?.updatedAt,
        subject?.updatedAt,
        chapter?.updatedAt,
        revision?.createdAt,
        material?.updatedAt,
        mock?.updatedAt,
        book?.updatedAt,
        exam?.updatedAt,
      ];
      const stamps = raw
        .filter((d): d is Date | string => d != null)
        .map((d) => new Date(d).getTime())
        .filter((t) => Number.isFinite(t) && t > 0);
      return stamps.length ? Math.max(...stamps) : null;
    } catch {
      return null;
    }
  },
  ["home-last-updated"],
  { revalidate: 300 }
);

const getHomeEvents = unstable_cache(
  async () => {
    try {
      const [classes, posts] = await Promise.all([
        prisma.liveClass.findMany({
          where: { status: { in: ["SCHEDULED", "LIVE", "ENDED"] } },
          orderBy: [{ scheduledAt: "desc" }],
          take: 30,
          select: {
            id: true,
            title: true,
            exam: true,
            scheduledAt: true,
            duration: true,
            status: true,
            youtubeUrl: true,
          },
        }),
        prisma.blogPost.findMany({
          where: { isPublished: true },
          orderBy: [{ publishedAt: "desc" }],
          take: 6,
          select: {
            id: true,
            title: true,
            slug: true,
            author: true,
            publishedAt: true,
          },
        }),
      ]);

      // Upcoming sessions first (a session is only "upcoming" if the derived
      // status says so — stored status goes stale), then announcements top the
      // list up to four so the section has content even with 0 upcoming.
      const decorated = decorateLiveClasses(classes);
      const upcoming = decorated
        .filter(
          (c) =>
            c.effectiveStatus === "SCHEDULED" || c.effectiveStatus === "LIVE"
        )
        .sort(
          (a, b) =>
            new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
        )
        .slice(0, 3);

      const items: HomeEvent[] = upcoming.map((c) => {
        const { day, mon } = dayParts(c.scheduledAt);
        return {
          id: c.id,
          href: `/examinations/${c.exam}/live/${c.id}`,
          title: c.title,
          kind: "class",
          badge: EXAM_LABELS[c.exam] ?? "General",
          day,
          mon,
          timeLabel: `${formatTime(c.scheduledAt)} · ${c.duration} min`,
        };
      });

      for (const p of posts) {
        if (items.length >= 4) break;
        const { day, mon } = dayParts(p.publishedAt);
        items.push({
          id: p.id,
          href: `/blog/${p.slug}`,
          title: p.title,
          kind: "announcement",
          badge: "Announcement",
          day,
          mon,
          timeLabel: p.author,
        });
      }

      return items;
    } catch {
      return [];
    }
  },
  ["home-events"],
  { revalidate: 120 }
);

const getHomeVideoCount = unstable_cache(
  async () => {
    try {
      return await prisma.liveClass.count({
        where: { recordingUrl: { not: null } },
      });
    } catch {
      return 0;
    }
  },
  ["home-video-count"],
  { revalidate: 3600 }
);

const getHomeBooks = unstable_cache(
  async () => {
    try {
      const rows = await prisma.book.findMany({
        where: { isRecommended: true },
        orderBy: [{ order: "asc" }, { title: "asc" }],
        take: 4,
        select: {
          id: true,
          title: true,
          author: true,
          subject: true,
          level: true,
          coverImageUrl: true,
        },
      });
      return rows.map((b) => ({
        ...b,
        // Legacy Blob hosts become direct media URLs (Phase 8 fix).
        coverImageUrl: toMediaUrl(b.coverImageUrl) || null,
      }));
    } catch {
      return [];
    }
  },
  ["home-books"],
  { revalidate: 3600 }
);

const getCheapestPlan = unstable_cache(
  async () => {
    try {
      const p = await prisma.plan.findFirst({
        where: { isListed: true },
        orderBy: { price: "asc" },
        select: { price: true, name: true },
      });
      return p ?? { price: 499, name: "Starter" };
    } catch {
      return { price: 499, name: "Starter" };
    }
  },
  ["home-cheapest-plan"],
  { revalidate: 600 }
);

const getHomeExperts = unstable_cache(
  async () => {
    try {
      const rows = await prisma.expert.findMany({
        where: { isAvailable: true },
        orderBy: { rating: "desc" },
        take: 6,
        select: {
          id: true,
          designation: true,
          specialization: true,
          photoUrl: true,
          rating: true,
          user: { select: { name: true } },
        },
      });
      return rows
        .map((e) => ({
          ...e,
          // Legacy Blob hosts become direct media URLs — next/image cannot
          // follow /api/blob's 307 (Phase 8 fix; raw Blob hosts are 403).
          photoUrl: toMediaUrl(e.photoUrl),
        }))
        .sort((a, b) => Number(!!b.photoUrl) - Number(!!a.photoUrl))
        .slice(0, 3);
    } catch {
      return [];
    }
  },
  ["home-experts"],
  { revalidate: 300 }
);

export default async function HomePage() {
  const [testimonials, posts, liveStats, cheapest, experts, books, events, videoCount, rating, contentStamp] =
    await Promise.all([
      getHomeTestimonials(),
      getHomePosts(),
      getHomeStats(),
      getCheapestPlan(),
      getHomeExperts(),
      getHomeBooks(),
      getHomeEvents(),
      getHomeVideoCount(),
      getHomeRating(),
      getHomeLastUpdated(),
    ]);

  const featured = testimonials.length > 0 ? testimonials : FALLBACK_TESTIMONIALS;

  // Live diploma tracks first (AHDP, DVP), then coming-soon
  const sortedTracks = [...DIPLOMA_TRACKS].sort((a, b) =>
    a.status === b.status ? 0 : a.status === "live" ? -1 : 1
  );

  // Home "Last updated": newest of the latest published post and ANY content
  // row (course, subject, mock, book, material…). Blog alone went stale at
  // 23 Aug 2026 while books and subjects kept shipping.
  const postTime = posts.length
    ? Math.max(...posts.map((p) => new Date(p.publishedAt).getTime()))
    : 0;
  const lastUpdatedMs = Math.max(postTime, contentStamp ?? 0);
  const lastUpdated = lastUpdatedMs > 0 ? new Date(lastUpdatedMs) : null;

  // Transform data to match client component types
  const clientExperts = experts.map((e) => ({
    id: e.id,
    designation: e.designation ?? "",
    specialization: e.specialization,
    photoUrl: e.photoUrl,
    rating: e.rating,
    user: { name: e.user.name },
  }));

  const clientFeatured = featured.map((t) => ({
    id: t.id,
    name: t.name,
    exam: t.exam,
    programme: t.programme ?? "",
    quote: t.quote,
    rating: t.rating,
  }));

  const clientPosts = posts.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    author: p.author,
    tags: p.tags ?? "",
    // unstable_cache hands the row back JSON-serialised, so publishedAt can be
    // a string rather than a Date — normalise either way.
    publishedAt: new Date(p.publishedAt).toISOString(),
    coverImageUrl: p.coverImageUrl,
  }));

  return (
    <HomePageClient
      programmes={programmes}
      liveStats={liveStats}
      cheapest={cheapest}
      experts={clientExperts}
      featured={clientFeatured}
      sortedTracks={sortedTracks}
      lastUpdated={lastUpdated}
      posts={clientPosts}
      books={books}
      events={events}
      media={{ photoCount: GALLERY_PHOTO_COUNT, videoCount }}
      rating={rating}
      EXPERT_COUNT_SOURCE_NOTE={EXPERT_COUNT_SOURCE_NOTE}
    />
  );
}