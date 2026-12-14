"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clapperboard,
  ExternalLink,
  Images,
  Play,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { GalleryAlbum } from "@/lib/gallery";

export type GalleryVideo = {
  id: string;
  title: string;
  dateLabel: string;
  /** External recording URL (YouTube) — opened in a new tab, never proxied. */
  href: string;
  badge: string;
  subject?: string | null;
};

const TABS = [
  { key: "photos", label: "Photos", Icon: Images },
  { key: "videos", label: "Videos", Icon: Clapperboard },
] as const;

export default function GalleryClient({
  albums,
  videos,
}: {
  albums: GalleryAlbum[];
  videos: GalleryVideo[];
}) {
  const [tab, setTab] = useState<"photos" | "videos">("photos");
  const [albumId, setAlbumId] = useState<string>("all");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const photos =
    albumId === "all"
      ? albums.flatMap((a) => a.photos)
      : albums.find((a) => a.id === albumId)?.photos ?? [];
  const photoCount = albums.reduce((n, a) => n + a.photos.length, 0);

  const closeLightbox = useCallback(() => setLightbox(null), []);

  // Keyboard navigation + scroll lock while the lightbox is open.
  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight")
        setLightbox((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft")
        setLightbox((i) =>
          i === null ? i : (i - 1 + photos.length) % photos.length
        );
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, photos.length, closeLightbox]);

  const active = lightbox !== null ? photos[lightbox] : null;

  return (
    <div>
      {/* Photos / Videos quicktabs — ICAR gallery pattern */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Gallery sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => {
              setTab(t.key);
              setLightbox(null);
            }}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition-colors ${
              tab === t.key
                ? "bg-primary text-white shadow"
                : "border border-primary/15 bg-white text-foreground hover:bg-primary/5 dark:text-[#101921]"
            }`}
          >
            <t.Icon className="h-4 w-4" aria-hidden="true" />
            {t.label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                tab === t.key ? "bg-white/20" : "bg-primary/10 text-primary"
              }`}
            >
              {t.key === "photos" ? photoCount : videos.length}
            </span>
          </button>
        ))}
      </div>

      {tab === "photos" ? (
        <div>
          {/* Album filter chips */}
          <div
            className="mt-5 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter photos by album"
          >
            {[
              { id: "all", title: "All photos", count: photoCount },
              ...albums.map((a) => ({
                id: a.id,
                title: a.title,
                count: a.photos.length,
              })),
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                aria-pressed={albumId === chip.id}
                onClick={() => {
                  setAlbumId(chip.id);
                  setLightbox(null);
                }}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  albumId === chip.id
                    ? "bg-[#0c4a6e] text-white shadow"
                    : "border border-primary/15 bg-white hover:bg-primary/5"
                }`}
              >
                {chip.title}
                <span className="ml-1.5 text-[10px] opacity-70">{chip.count}</span>
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p, i) => (
              <button
                key={p.src}
                type="button"
                onClick={() => setLightbox(i)}
                aria-label={`View photo: ${p.caption ?? p.alt}`}
                className="group relative aspect-square overflow-hidden rounded-xl border border-primary/10 bg-[#0c4a6e] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Image
                  src={p.src}
                  alt={p.alt}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  loading="lazy"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                />
                <span
                  className="absolute inset-0 flex items-end bg-gradient-to-t from-[#0c4a6e]/80 via-transparent to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  aria-hidden="true"
                >
                  <span className="truncate text-[11px] font-bold text-white">
                    {p.caption ?? p.alt}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : videos.length === 0 ? (
        <div className="va-card-hover mt-5 rounded-[1.5rem] border border-primary/5 bg-white p-5 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0c4a6e]/10">
            <Clapperboard className="h-6 w-6 text-[#0c4a6e]" aria-hidden="true" />
          </div>
          <p className="font-semibold">No recordings published yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Recorded sessions are added to the gallery after every live class —
            check the schedule for what&apos;s coming up.
          </p>
          <Link
            href="/live-classes"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-primary/15 bg-white px-4 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white"
          >
            Live Classes <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="va-divider-dots mx-auto my-4 max-w-[120px]">
            <span />
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {videos.map((v) => (
            <a
              key={v.id}
              href={v.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group va-card-hover relative overflow-hidden rounded-[1.25rem] border border-primary/10 bg-white shadow-sm transition-all hover:border-primary/20 hover:shadow-lg"
            >
              {/* Poster stand-in: gradient + play affordance (no remote
                  thumbnail, so next/image needs no remotePatterns entry). */}
              <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-[#0c4a6e] via-[#075985] to-[#0284c7]">
                <div
                  className="absolute inset-0 opacity-10"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
                    backgroundSize: "18px 18px",
                  }}
                  aria-hidden="true"
                />
                <span className="absolute left-3 top-3 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                  Recorded
                </span>
                <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition-transform group-hover:scale-110">
                  <Play className="h-6 w-6 fill-current" aria-hidden="true" />
                </span>
              </div>
              <div className="p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge className="rounded-full bg-[#d4a843]/15 px-2 py-0.5 text-[10px] font-bold text-[#8a6d1b] hover:bg-[#d4a843]/15">
                    {v.badge}
                  </Badge>
                  {v.subject && (
                    <span className="truncate text-[11px] text-muted-foreground">
                      {v.subject}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-bold leading-snug transition-colors group-hover:text-primary">
                  {v.title}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {v.dateLabel}
                </p>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {active && lightbox !== null && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close photo viewer"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((lightbox - 1 + photos.length) % photos.length);
            }}
            aria-label="Previous photo"
            className="absolute left-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-6"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((lightbox + 1) % photos.length);
            }}
            aria-label="Next photo"
            className="absolute right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-6"
          >
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <div
            className="max-h-[85vh] w-full max-w-4xl px-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#0c4a6e]">
              <Image
                src={active.src}
                alt={active.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-contain"
              />
            </div>
            <p className="mt-3 text-center text-sm text-white/85">
              {active.caption ?? active.alt}
            </p>
            <p className="mt-1 text-center text-xs text-white/50">
              {lightbox + 1} / {photos.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
