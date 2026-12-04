"use client";

import { useState } from "react";

export default function ImportantLinkCard({
  name,
  href,
  logo,
  short,
  color,
  duplicate = false,
}: {
  name: string;
  href: string;
  logo: string;
  short: string;
  color: string;
  /** Second copy of a marquee loop — hidden from assistive tech and removed
   *  from the tab order so each link is announced/reached only once. */
  duplicate?: boolean;
}) {
  const [errored, setErrored] = useState(false);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`Visit ${name}`}
      aria-hidden={duplicate || undefined}
      tabIndex={duplicate ? -1 : undefined}
      className="flex flex-col items-center gap-2 rounded-xl border bg-background p-4 text-center hover:border-primary hover:shadow-md transition-all shrink-0 w-28 md:w-32"
    >
      {logo && !errored ? (
        <img
          src={logo}
          alt={`${name} logo`}
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
          className="h-14 w-14 object-contain"
          onError={() => setErrored(true)}
        />
      ) : (
        <div
          className="h-14 w-14 rounded-full flex items-center justify-center text-white font-bold text-sm"
          style={{ backgroundColor: color }}
        >
          {short}
        </div>
      )}
      <span className="text-sm font-medium text-foreground">{name}</span>
    </a>
  );
}
