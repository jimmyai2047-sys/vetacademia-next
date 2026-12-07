"use client";
import Image from "next/image";
import { useEffect, useState } from "react";

// One slide per animal class the site teaches: domestic, pets, poultry,
// birds, wild (herbivores + carnivores), reptiles, aquatic (+ penguins
// as a bonus). Only the active + next slide mount at any time, so extra
// slides cost no extra downloads on mobile data — only the first is
// priority/eager.
const slides = [
  { src: "/images/hero-domestic-goats.webp", alt: "Domestic goats — dairy goat herd on a hillside" },
  { src: "/images/hero-birds-toucan.webp", alt: "Birds — mountain toucan perched beside orchids" },
  { src: "/images/hero-wild-zebra.webp", alt: "Wild animals — zebra at sunset on the savanna" },
  { src: "/images/hero-aquatic-jellyfish.webp", alt: "Aquatic animals — moon jellyfish drifting in the deep sea" },
  { src: "/images/hero-carnivore-polar-bears.webp", alt: "Carnivorous animals — polar bear cubs on the sea ice" },
  { src: "/images/hero-herbivore-elephant.webp", alt: "Herbivorous animals — elephant grazing on grass" },
  { src: "/images/hero-pet-cat.webp", alt: "Pets — tabby cat with green eyes in close-up" },
  { src: "/images/hero-poultry-rooster.webp", alt: "Poultry — rooster in close-up profile" },
  { src: "/images/hero-reptile-chameleon.webp", alt: "Reptiles — panther chameleon on a branch" },
  { src: "/images/hero-wild-lion.webp", alt: "Wild carnivorous animals — male lion at rest" },
  { src: "/images/hero-birds-peacock.webp", alt: "Birds — peacock displaying its tail feathers" },
  { src: "/images/hero-penguins.webp", alt: "Adélie penguins diving from an iceberg in Antarctica" },
];

export default function HeroCarousel() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [paused]);
  return (
    <div
      className="relative h-[260px] sm:h-[340px] md:h-[380px] lg:h-[400px] overflow-hidden rounded-[1.5rem] md:rounded-[2rem] border bg-muted shadow-2xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((s, i) => {
        // Only mount active + next slide; others render nothing (saves image fetches).
        const isActive = i === idx;
        const isNext = i === (idx + 1) % slides.length;
        if (!isActive && !isNext) return null;
        return (
          <Image
            key={s.src}
            src={s.src}
            alt={s.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 560px"
            className={`object-cover transition-opacity duration-700 ${isActive ? "opacity-100" : "opacity-0"}`}
            priority={i === 0}
            fetchPriority={i === 0 ? "high" : "low"}
            loading={i === 0 ? "eager" : "lazy"}
          />
        );
      })}
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-black/5 to-transparent pointer-events-none" />
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1" role="group" aria-label="Hero images">
        {slides.map((s, i) => (
          <button
            key={s.src}
            type="button"
            aria-current={i === idx}
            aria-label={`Show image ${i + 1} of ${slides.length}: ${s.alt}`}
            onClick={() => setIdx(i)}
            className="flex items-center justify-center p-2 -m-0.5"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 rounded-full transition-all ${i === idx ? "w-5 bg-white" : "w-1.5 bg-white/50"}`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
