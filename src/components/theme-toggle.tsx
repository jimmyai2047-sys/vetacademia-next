"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// Same key the syllabus-page toggle uses, so both controls stay in sync.
const DARK_KEY = "syllabus-dark";

/**
 * Applies the saved light/dark preference on every page load. Previously the
 * toggle only mounted on /syllabus/[programme], so the choice was dropped on
 * any other route — and no control existed there to set it again.
 */
export function ThemeInit() {
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DARK_KEY);
      if (saved === "1") document.documentElement.classList.add("dark");
      else if (saved === "0") document.documentElement.classList.remove("dark");
    } catch {
      /* private mode — default light is fine */
    }
  }, []);
  return null;
}

/**
 * Light/Dark switch for the header. `tone="navy"` sits on the always-dark
 * #0c4a6e band, so it keeps white styling in both themes; `tone="surface"`
 * flips with the page theme for use on light cards and the mobile sheet.
 */
export default function ThemeToggle({
  tone = "surface",
  className = "",
}: {
  tone?: "navy" | "surface";
  className?: string;
}) {
  const [dark, setDark] = useState(false);

  // Sync from the document (set by ThemeInit or the syllabus toggle) so the
  // button never disagrees with the page it sits on.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after hydration to avoid a server/client mismatch
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem(DARK_KEY, next ? "1" : "0");
    } catch {
      /* private mode — session-only toggle */
    }
    document.documentElement.classList.toggle("dark", next);
  }

  const tones =
    tone === "navy"
      ? "border-white/25 bg-white/15 text-white hover:bg-white/25 hover:text-white"
      : "border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground";

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`gap-1.5 rounded-full px-2.5 ${tones} ${className}`}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      <span className="hidden text-[12px] font-bold sm:inline">
        {dark ? "Light" : "Dark"}
      </span>
    </Button>
  );
}
