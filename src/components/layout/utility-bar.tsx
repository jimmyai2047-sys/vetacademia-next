"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  FacebookIcon,
  InstagramIcon,
  WhatsAppIcon,
  TelegramIcon,
  YouTubeIcon,
} from "@/components/social-icons";
import { SOCIAL_LINKS } from "@/lib/social";
import { useSiteLanguage } from "@/components/site-language-context";
import { SITE_LANGS } from "@/dictionaries/site-languages";

// Text-size steps, mirroring ICAR's −A / A / +A accessibility control.
// Applied to <html> so every rem-based Tailwind size scales with it.
const SCALE_STEPS = [87.5, 100, 112.5, 125];
const SCALE_KEY = "va-font-scale";

const socials = [
  { name: "Facebook", href: SOCIAL_LINKS.facebook, Icon: FacebookIcon },
  { name: "Instagram", href: SOCIAL_LINKS.instagram, Icon: InstagramIcon },
  { name: "WhatsApp", href: SOCIAL_LINKS.whatsapp, Icon: WhatsAppIcon },
  { name: "Telegram", href: SOCIAL_LINKS.telegram, Icon: TelegramIcon },
  { name: "YouTube", href: SOCIAL_LINKS.youtube, Icon: YouTubeIcon },
];

/**
 * ICAR-style top utility strip: skip link, text-size controls, phone and
 * social channels on the brand gold band. Sits above the sticky navbar, so it
 * scrolls away with the page. Hidden on /admin like the navbar itself.
 */
export default function UtilityBar() {
  const pathname = usePathname();
  const { lang, dict, setLang } = useSiteLanguage();
  // The current scale never drives rendering — it only feeds the next step —
  // so a ref keeps it out of the render path (and out of setState-in-effect).
  const scaleRef = useRef(100);

  // Restore a saved text scale after mount (localStorage is client-only).
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(SCALE_KEY));
      if (SCALE_STEPS.includes(saved)) {
        scaleRef.current = saved;
        document.documentElement.style.fontSize = `${saved}%`;
      }
    } catch {
      /* private mode — defaults are fine */
    }
  }, []);

  const applyScale = (value: number) => {
    scaleRef.current = value;
    try {
      localStorage.setItem(SCALE_KEY, String(value));
    } catch {
      /* private mode — scale just won't persist */
    }
    document.documentElement.style.fontSize = `${value}%`;
  };

  const stepScale = (direction: 1 | -1) => {
    const current = SCALE_STEPS.indexOf(scaleRef.current);
    const base = current === -1 ? 1 : current;
    const next = Math.min(SCALE_STEPS.length - 1, Math.max(0, base + direction));
    applyScale(SCALE_STEPS[next]);
  };

  if (pathname?.startsWith("/admin")) return null;

  const btn =
    "flex h-5 min-w-5 items-center justify-center rounded bg-white/20 px-1.5 text-[11px] font-bold leading-none transition-colors hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div
      className="bg-[#d4a843] text-white"
      role="region"
      aria-label={dict.siteUtilities}
    >
      <div className="container mx-auto flex h-9 items-center justify-between gap-4 px-3 text-[13px] sm:px-4">
        {/* Left: skip link + text-size controls */}
        <div className="hidden items-center gap-4 md:flex">
          <a
            href="#main-content"
            className="font-medium underline-offset-2 hover:underline"
          >
            {dict.skipToContent}
          </a>
          <span className="hidden items-center gap-2 lg:flex">
            <span className="font-medium text-white/90">{dict.accessibility}</span>
            <button
              type="button"
              onClick={() => stepScale(-1)}
              aria-label={dict.textSmaller}
              className={btn}
            >
              A&minus;
            </button>
            <button
              type="button"
              onClick={() => applyScale(100)}
              aria-label={dict.textReset}
              className={btn}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => stepScale(1)}
              aria-label={dict.textBigger}
              className={btn}
            >
              A+
            </button>
          </span>
        </div>

        {/* Right: language switch + phone + social channels */}
        <div className="flex items-center gap-3">
          {/* EN/हिंदी toggle — ICAR's Language control. Chrome strings only. */}
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label={dict.languageLabel}
          >
            {SITE_LANGS.map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => setLang(s.code)}
                aria-pressed={lang === s.code}
                className={`flex h-5 min-w-8 items-center justify-center rounded px-1.5 text-[11px] font-bold leading-none transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                  lang === s.code
                    ? "bg-white text-[#8a6d1b]"
                    : "bg-white/20 text-white hover:bg-white/40"
                }`}
              >
                {s.short}
              </button>
            ))}
          </div>
          <span className="h-4 w-px bg-white/40" aria-hidden="true" />
          <a
            href="tel:+918949929291"
            className="hidden items-center gap-1.5 font-medium hover:underline sm:flex"
          >
            +91-89499 29291
          </a>
          <span className="hidden h-4 w-px bg-white/40 sm:block" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            {socials.map(({ name, href, Icon }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`VetAcademia on ${name}`}
                title={`${dict.followOn} ${name}`}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/35"
              >
                <Icon className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
