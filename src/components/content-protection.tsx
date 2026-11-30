"use client";

import { useEffect } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Enhanced content protection (client-side). Renders nothing itself — it
// attaches page-level listeners and toggles two body classes whose styles live
// in globals.css:
//
//   body.va-shield          → tiled per-user watermark (pseudo-element, text
//                             from --va-wm-bg set below) + print stylesheet
//   body.va-shield-blur     → .chapter-content blurs while the tab is hidden or
//                             the window loses focus (screenshot friction)
//
// While mounted (reader / chapter views):
//   • copy / cut / contextmenu / dragstart / selectstart blocked outside inputs
//   • keyboard: Ctrl|⌘+C/S/A/P blocked, F12, Ctrl|⌘+Shift+I/J/C/K (devtools),
//     Ctrl|⌘+U (view-source), PrintScreen (also attempts clipboard clear)
//   • tab-switch blur on window blur / visibilitychange
//
// Honest limit: a website cannot stop OS-level screenshots (Win+Shift+S,
// phone camera). The watermark is the real deterrent for those; this component
// raises the effort for casual copying only.
// ─────────────────────────────────────────────────────────────────────────────

let activeInstances = 0;

const DEFAULT_WM = "VetAcademia · Protected Content";

function isEditable(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || typeof el !== "object" || !el.tagName) return false;
  const tag = el.tagName.toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable === true;
}

function watermarkBackground(label: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="300">` +
    `<text x="10" y="170" font-family="Arial, sans-serif" font-size="17" fill="rgba(15,23,42,0.11)" ` +
    `transform="rotate(-24 10 170)">${label.replace(/[<>&"']/g, " ")}</text>` +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export default function ContentProtection({ label }: { label?: string | null }) {
  useEffect(() => {
    activeInstances += 1;
    document.body.classList.add("va-shield");

    if (label) {
      document.documentElement.style.setProperty("--va-wm-bg", watermarkBackground(label));
    }

    const block = (e: Event) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
    };

    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const shiftMod = e.ctrlKey && e.shiftKey;
      const k = e.key.toLowerCase();
      const modKey = mod && ["c", "s", "p", "a", "u"].includes(k);
      const devtools =
        e.key === "F12" || (shiftMod && ["i", "j", "c", "k"].includes(k));
      const shot = e.key === "PrintScreen";

      if (modKey && isEditable(e.target)) return; // keep copy/paste in forms
      if (shot || devtools || modKey) {
        e.preventDefault();
        e.stopPropagation();
        if (shot) {
          try {
            navigator.clipboard?.writeText("").catch(() => {});
          } catch {
            /* clipboard blocked — watermark still covers any capture */
          }
        }
      }
    };

    const onHide = () => document.body.classList.add("va-shield-blur");
    const onShow = () => document.body.classList.remove("va-shield-blur");
    const onVis = () => {
      if (document.visibilityState === "hidden") onHide();
      else onShow();
    };

    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("contextmenu", block);
    document.addEventListener("dragstart", block);
    document.addEventListener("selectstart", block);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("blur", onHide);
    window.addEventListener("focus", onShow);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("dragstart", block);
      document.removeEventListener("selectstart", block);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", onHide);
      window.removeEventListener("focus", onShow);
      document.removeEventListener("visibilitychange", onVis);

      activeInstances = Math.max(0, activeInstances - 1);
      if (activeInstances === 0) {
        document.body.classList.remove("va-shield", "va-shield-blur");
      }
    };
  }, [label]);

  return null;
}
