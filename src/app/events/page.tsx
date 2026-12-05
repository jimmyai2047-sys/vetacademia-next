import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Megaphone,
  Play,
  Radio,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { decorateLiveClasses } from "@/lib/live-class-status";
import { DecorativePageHeader } from "@/components/decorative/page-header";
import {
  EXAM_LABELS,
  dayParts,
  formatDate,
  formatTime,
  monthKey,
  monthLabel,
} from "@/lib/events";

export const metadata = {
  title: "VetAcademia | Events Calendar — Live Sessions & Announcements",
  description:
    "Every upcoming live class, past recording and VetAcademia announcement on one calendar — each entry links straight to the class or the blog post.",
  alternates: { canonical: "https://www.vetacademia.in/events" },
  openGraph: {
    title: "VetAcademia | Events Calendar — Live Sessions & Announcements",
    description:
      "Every upcoming live class, past recording and VetAcademia announcement on one calendar.",
    url: "https://www.vetacademia.in/events",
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

type ClassRow = {
  id: string;
  title: string;
  exam: string;
  subject: string | null;
  scheduledAt: Date;
  duration: number;
  status: string;
  youtubeUrl: string | null;
  recordingUrl: string | null;
  isDemo: boolean;
};

export default async function EventsPage() {
  // Two independent queries with independent fallbacks: one failing table
  // must not blank the calendar (same pattern as the live-classes page).
  const [classes, posts] = await Promise.all([
    prisma.liveClass
      .findMany({
        where: { status: { in: ["SCHEDULED", "LIVE", "ENDED"] } },
        orderBy: [{ scheduledAt: "desc" }],
        take: 100,
        select: {
          id: true,
          title: true,
          exam: true,
          subject: true,
          scheduledAt: true,
          duration: true,
          status: true,
          youtubeUrl: true,
          recordingUrl: true,
          isDemo: true,
        },
      })
      .catch((err) => {
        console.error("Events page class query error:", err);
        return [] as ClassRow[];
      }),
    prisma.blogPost
      .findMany({
        where: { isPublished: true },
        orderBy: [{ publishedAt: "desc" }],
        take: 12,
        select: {
          id: true,
          title: true,
          slug: true,
          author: true,
          tags: true,
          publishedAt: true,
        },
      })
      .catch((err) => {
        console.error("Events page post query error:", err);
        return [];
      }),
  ]);

  // Stored status is a manual dropdown and goes stale — bucket by the derived
  // status so an old session can never still read "LIVE NOW".
  const decorated = decorateLiveClasses(classes as ClassRow[]);

  const upcoming = decorated
    .filter(
      (c) => c.effectiveStatus === "SCHEDULED" || c.effectiveStatus === "LIVE"
    )
    .sort(
      (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    );

  type TimelineRow = {
    key: string;
    date: Date;
    kind: "class" | "announcement";
    title: string;
    href: string;
    badge: string;
    meta: string;
    recording: boolean;
    isDemo: boolean;
  };

  const rows: TimelineRow[] = [
    ...decorated
      .filter((c) => c.effectiveStatus === "ENDED")
      .map<TimelineRow>((c) => ({
        key: `c-${c.id}`,
        date: new Date(c.scheduledAt),
        kind: "class",
        title: c.title,
        href: `/examinations/${c.exam}/live/${c.id}`,
        badge: EXAM_LABELS[c.exam] ?? "General",
        meta: [
          formatTime(c.scheduledAt),
          c.subject,
          c.duration ? `${c.duration} min` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        recording: !!c.recordingUrl,
        isDemo: c.isDemo,
      })),
    ...posts.map<TimelineRow>((p) => ({
      key: `p-${p.id}`,
      date: new Date(p.publishedAt),
      kind: "announcement",
      title: p.title,
      href: `/blog/${p.slug}`,
      // Exam/tag context already rides in `meta` for announcements.
      badge: "",
      meta: [p.author, p.tags].filter(Boolean).join(" · "),
      recording: false,
      isDemo: false,
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  // Month groups, newest first.
  const months = new Map<string, TimelineRow[]>();
  for (const row of rows) {
    const k = monthKey(row.date);
    const list = months.get(k);
    if (list) list.push(row);
    else months.set(k, [row]);
  }

  return (
    <div className="flex flex-col">
      {/* Decorative Hero */}
      <div className="container mx-auto px-4 pt-5">
        <DecorativePageHeader
          badge="Calendar"
          title="Events"
          titleHighlight="& Announcements"
          description="Every live class, recorded session and VetAcademia announcement in date order — upcoming sessions up top, past entries grouped by month."
          variant="amber"
        />
      </div>

      {/* Upcoming sessions */}
      <section className="container mx-auto mt-6 px-4" aria-labelledby="upcoming-heading">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
          </span>
          <h2 id="upcoming-heading" className="text-xl font-bold md:text-2xl">
            Upcoming
          </h2>
          <Badge variant="secondary" className="rounded-full text-xs">
            {upcoming.length}
          </Badge>
        </div>

        {upcoming.length === 0 ? (
          <div className="va-card-hover rounded-[1.5rem] border border-primary/5 bg-white p-5 text-center shadow-sm dark:text-[#101921]">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <CalendarDays className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <p className="font-semibold">No sessions on the calendar right now</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              New live classes are announced a few days ahead — watch the blog,
              or browse the recordings already in the library.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link
                href="/live-classes"
                className="rounded-xl border border-primary/15 bg-white px-4 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white"
              >
                All Live Classes
              </Link>
              <Link
                href="/blog"
                className="rounded-xl border border-primary/15 bg-white px-4 py-2 text-sm font-bold transition-colors hover:bg-primary/5"
              >
                Read the Blog
              </Link>
            </div>
            <div className="va-divider-dots mx-auto my-4 max-w-[120px]">
              <span />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((c) => {
              const { day, mon } = dayParts(c.scheduledAt);
              return (
                <Link
                  key={c.id}
                  href={`/examinations/${c.exam}/live/${c.id}`}
                  className="group va-card-hover relative overflow-hidden rounded-[1.25rem] border border-primary/10 bg-white shadow-sm transition-all hover:border-primary/20 hover:shadow-lg dark:text-[#101921]"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-[#d4a843] to-primary opacity-40"
                    aria-hidden="true"
                  />
                  <div className="flex gap-3 p-4">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#0c4a6e] text-white">
                      <span className="text-lg font-extrabold leading-none">
                        {day}
                      </span>
                      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d4a843]">
                        {mon}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            c.effectiveStatus === "LIVE"
                              ? "bg-red-50 text-red-600"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              c.effectiveStatus === "LIVE"
                                ? "animate-pulse bg-red-500"
                                : "bg-blue-500"
                            }`}
                            aria-hidden="true"
                          />
                          {c.effectiveStatus === "LIVE" ? "LIVE" : "Scheduled"}
                        </span>
                        <span className="rounded-full bg-[#d4a843]/15 px-2 py-0.5 text-[10px] font-bold text-[#8a6d1b]">
                          {EXAM_LABELS[c.exam] ?? "General"}
                        </span>
                        {c.isDemo && (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                            Free Demo
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-bold leading-snug transition-colors group-hover:text-primary">
                        {c.title}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatTime(c.scheduledAt)} &middot; {formatDate(c.scheduledAt)}
                        </span>
                        {c.subject && <span>&middot; {c.subject}</span>}
                        {c.duration ? <span>&middot; {c.duration} min</span> : null}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Past sessions + announcements, grouped by month */}
      {rows.length > 0 && (
        <section
          className="container mx-auto mt-8 px-4 pb-8"
          aria-labelledby="past-heading"
        >
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0c4a6e]/10">
              <Megaphone className="h-4 w-4 text-[#0c4a6e] dark:text-[#7dd3fc]" aria-hidden="true" />
            </span>
            <h2 id="past-heading" className="text-xl font-bold md:text-2xl">
              Past Sessions &amp; Announcements
            </h2>
            <Badge variant="secondary" className="rounded-full text-xs">
              {rows.length}
            </Badge>
          </div>

          <div className="space-y-8">
            {[...months.entries()].map(([key, list]) => (
              <div key={key}>
                <div className="mb-3 flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-[#d4a843] ring-4 ring-[#d4a843]/15"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-extrabold uppercase tracking-widest text-[#0c4a6e] dark:text-[#7dd3fc]">
                    {monthLabel(key)}
                  </h3>
                  <span
                    className="h-px flex-1 bg-gradient-to-r from-[#d4a843]/40 to-transparent"
                    aria-hidden="true"
                  />
                  <span className="text-xs text-muted-foreground">
                    {list.length} {list.length === 1 ? "entry" : "entries"}
                  </span>
                </div>

                <div className="ml-1 space-y-3 border-l-2 border-primary/10 pl-4 md:pl-6">
                  {list.map((row) => {
                    const { day, mon } = dayParts(row.date);
                    return (
                      <Link
                        key={row.key}
                        href={row.href}
                        className="group flex items-start gap-3 rounded-xl border border-primary/5 bg-white p-3 shadow-sm transition-all hover:border-primary/20 hover:shadow-md dark:text-[#101921]"
                      >
                        <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-[#0c4a6e]/10 bg-[#0c4a6e]/5">
                          <span className="text-sm font-extrabold leading-none text-[#0c4a6e]">
                            {day}
                          </span>
                          <span className="mt-0.5 text-[9px] font-bold uppercase text-[#0c4a6e]/70">
                            {mon}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {row.kind === "class" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                                <Radio className="h-3 w-3" aria-hidden="true" />
                                Live Class
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#d4a843]/15 px-2 py-0.5 text-[10px] font-bold text-[#8a6d1b]">
                                <Megaphone className="h-3 w-3" aria-hidden="true" />
                                Announcement
                              </span>
                            )}
                            {row.recording && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#0c4a6e]/10 px-2 py-0.5 text-[10px] font-bold text-[#0c4a6e]">
                                <Play className="h-3 w-3" aria-hidden="true" />
                                Recording
                              </span>
                            )}
                            {row.isDemo && (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                Free Demo
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-bold leading-snug transition-colors group-hover:text-primary">
                            {row.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {row.badge}
                            {row.badge && row.meta ? " · " : ""}
                            {row.meta}
                          </p>
                        </div>
                        <ArrowRight
                          className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
