"use client";

import Link from "next/link";
import { GraduationCap, Mail, Phone, MapPin } from "lucide-react";
import SocialLinks from "@/components/social-icons";
import { useSiteLanguage } from "@/components/site-language-context";
import { FOOTER_LINK_HI } from "@/dictionaries/site-ui";

// Dense, institutional link columns in the ICAR footer's style: short labels,
// tight stacks, no ornament. Grouped the way a student actually navigates.
const footerLinks = {
  programmes: [
    { name: "Diploma Basket (10 states)", href: "/diplomas" },
    { name: "A.H.D.P.", href: "/syllabus/ahdp" },
    { name: "B.V.Sc & A.H.", href: "/syllabus/bvsc" },
    { name: "M.V.Sc", href: "/syllabus/mvsc" },
    { name: "Ph.D", href: "/syllabus/phd" },
    { name: "Books", href: "/books" },
    { name: "Live Classes", href: "/live-classes" },
    { name: "Events Calendar", href: "/events" },
  ],
  study: [
    { name: "Examinations", href: "/examinations" },
    { name: "The Catalog", href: "/catalog" },
    { name: "Preparation Hub", href: "/prepare" },
    { name: "Mock Tests", href: "/mock-tests" },
    { name: "Study Materials", href: "/study-materials" },
    { name: "Previous Year Papers", href: "/papers" },
    { name: "Flashcards", href: "/flashcards" },
    { name: "Drug Guide", href: "/drug-guide" },
  ],
  community: [
    { name: "Community", href: "/community" },
    { name: "Blog", href: "/blog" },
    { name: "Media Gallery", href: "/gallery" },
    { name: "Success Stories", href: "/testimonials" },
    { name: "Expert Consultation", href: "/experts" },
    { name: "Vet Reference Guide", href: "/vets" },
    { name: "Saved Items", href: "/saved" },
    { name: "Free Demo & Preview", href: "/demo" },
  ],
  useful: [
    { name: "About Us", href: "/about" },
    { name: "Admission Form", href: "/admission" },
    { name: "Pricing", href: "/pricing" },
    { name: "Advisory", href: "/advisory" },
    { name: "Farmers Corner", href: "/farmers" },
    { name: "Help Center", href: "/help" },
    { name: "FAQs", href: "/faqs" },
    { name: "Contact Us", href: "/contact" },
  ],
  legal: [
    { name: "Privacy Policy", href: "/privacy" },
    { name: "Terms of Service", href: "/terms" },
    { name: "Refund Policy", href: "/refund-policy" },
  ],
};

// Only the four column-title keys — keyof SiteDict would now also admit the
// copyright function (site-ui.ts) into dict[col.titleKey] as a ReactNode.
const columns: {
  titleKey: "colProgrammes" | "colStudy" | "colCommunity" | "colUseful";
  links: { name: string; href: string }[];
}[] = [
  { titleKey: "colProgrammes", links: footerLinks.programmes },
  { titleKey: "colStudy", links: footerLinks.study },
  { titleKey: "colCommunity", links: footerLinks.community },
  { titleKey: "colUseful", links: footerLinks.useful },
];

export default function Footer() {
  const { lang, dict } = useSiteLanguage();
  // Hindi link labels come from the href map; anything missing (the
  // syllabus programme names, which are proper nouns) stays English.
  const label = (link: { name: string; href: string }) =>
    lang === "hi" ? FOOTER_LINK_HI[link.href] ?? link.name : link.name;

  return (
    <footer className="relative border-t-2 border-[#d4a843] bg-[#082f49] text-white">
      {/* Main footer: brand block + dense link columns */}
      <div className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-6 lg:gap-10">
          {/* Brand + contact */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-white/20 shadow-[0_4px_16px_rgba(0,0,0,0.25)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/favicon-192x192.png"
                  alt="VetAcademia"
                  className="h-10 w-10 object-contain"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-base font-bold text-white">
                  <GraduationCap className="h-4 w-4 text-[#d4a843]" />
                  VetAcademia
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-white/60">
                  {dict.footerTagline}
                </span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-white/60">
              {dict.footerDesc}
            </p>

            <ul className="mt-4 space-y-2 text-[13px] text-white/70">
              <li className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#d4a843]" />
                <a href="mailto:contact@vetacademia.in" className="hover:text-white hover:underline">
                  contact@vetacademia.in
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#d4a843]" />
                <a href="tel:+918949929291" className="hover:text-white hover:underline">
                  +91-89499 29291
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#d4a843]" />
                <span>{dict.footerHours}</span>
              </li>
            </ul>

            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#d4a843]">
                {dict.footerConnect}
              </p>
              <SocialLinks className="mt-2.5" />
            </div>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.titleKey}>
              <h3 className="border-b border-white/15 pb-2 text-[13px] font-bold uppercase tracking-wide text-[#d4a843]">
                {dict[col.titleKey]}
              </h3>
              <ul className="mt-3 space-y-1.5">
                {col.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-[13px] leading-snug text-white/60 transition-colors hover:text-white hover:underline"
                    >
                      {label(link)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 bg-[#061f33]">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col gap-3 text-[12.5px] text-white/55 md:flex-row md:items-center md:justify-between">
            {/* suppressHydrationWarning: prerendered pages keep the build-year
                server-side; the client re-renders with the live year, so the
                copyright rolls 2026 → 2027 on 1 Jan without a redeploy. */}
            <p suppressHydrationWarning>
              {dict.copyright(new Date().getFullYear())}
            </p>
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {footerLinks.legal.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} className="transition-colors hover:text-white hover:underline">
                    {label(link)}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {dict.allSystems}
            </p>
          </div>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-white/35">
            {dict.photoCredit}
          </p>
        </div>
      </div>
    </footer>
  );
}
