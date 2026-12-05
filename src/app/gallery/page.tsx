import { prisma } from "@/lib/prisma";
import { GALLERY_ALBUMS, GALLERY_PHOTO_COUNT } from "@/lib/gallery";
import GalleryClient, {
  type GalleryVideo,
} from "@/components/gallery/gallery-client";
import { DecorativePageHeader } from "@/components/decorative/page-header";
import { EXAM_LABELS, formatDate } from "@/lib/events";

export const metadata = {
  title: "VetAcademia | Media Gallery — Photos & Recorded Sessions",
  description:
    "Photos from across VetAcademia's programmes, features and course covers, plus every recorded live session — watchable straight from the gallery.",
  alternates: { canonical: "https://www.vetacademia.in/gallery" },
  openGraph: {
    title: "VetAcademia | Media Gallery — Photos & Recorded Sessions",
    description:
      "Photos from across VetAcademia's programmes plus every recorded live session — watchable straight from the gallery.",
    url: "https://www.vetacademia.in/gallery",
    type: "website",
    siteName: "VetAcademia",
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

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  // Videos are LiveClass rows that carry a recording. A row with a recording
  // is gallery-worthy regardless of its stored status, so filter on the URL
  // itself rather than on the manual status dropdown.
  const rows = await prisma.liveClass
    .findMany({
      where: { recordingUrl: { not: null } },
      orderBy: [{ scheduledAt: "desc" }],
      take: 36,
      select: {
        id: true,
        title: true,
        exam: true,
        subject: true,
        scheduledAt: true,
        recordingUrl: true,
      },
    })
    .catch((err) => {
      console.error("Gallery page DB error:", err);
      return [];
    });

  const videos: GalleryVideo[] = rows
    .filter((r) => !!r.recordingUrl)
    .map((r) => ({
      id: r.id,
      title: r.title,
      dateLabel: formatDate(r.scheduledAt),
      href: r.recordingUrl as string,
      badge: EXAM_LABELS[r.exam] ?? "General",
      subject: r.subject,
    }));

  return (
    <div className="flex flex-col">
      {/* Decorative Hero */}
      <div className="container mx-auto px-4 pt-5">
        <DecorativePageHeader
          badge="Media Gallery"
          title="Photos &"
          titleHighlight="Recorded Sessions"
          description={`Every photo across VetAcademia's programmes, features and course covers — plus every recorded live session, linked straight to its video.`}
          variant="blue"
        />
      </div>

      {/* Albums + videos */}
      <section className="py-6 md:py-7" aria-label="Media gallery">
        <div className="container mx-auto max-w-7xl px-4">
          <div className="va-card-hover rounded-[1.5rem] border border-primary/5 bg-white p-4 shadow-sm md:p-5 dark:text-[#101921]">
            <div
              className="-mx-5 -mt-5 mb-5 h-1 bg-gradient-to-r from-primary via-[#d4a843] to-primary opacity-40 md:-mx-6 md:-mt-6 rounded-t-[1.5rem]"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold md:text-2xl">
                {GALLERY_PHOTO_COUNT} Photos
              </h2>
              <span className="text-muted-foreground">&middot;</span>
              <h2 className="text-xl font-bold md:text-2xl">
                {videos.length} {videos.length === 1 ? "Video" : "Videos"}
              </h2>
            </div>
            <div className="va-divider-dots my-4 max-w-[160px]">
              <span />
            </div>
            <GalleryClient albums={GALLERY_ALBUMS} videos={videos} />
          </div>
        </div>
      </section>
    </div>
  );
}
