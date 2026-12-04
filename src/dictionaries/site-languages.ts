// Language list + helpers for the site-wide EN/हिंदी switcher in the utility
// bar (ICAR's Language control). Scope: chrome strings only — exam-prep
// content and DB rows stay English. The Animal Owner section keeps its own
// 9-language system (see farmer-languages.ts).

export const SITE_LANG_COOKIE = "va-site-lang";
export const SITE_LANG_STORAGE = "va-site-lang";

export const SITE_LANGS = [
  { code: "en", label: "English", short: "EN" },
  { code: "hi", label: "हिन्दी", short: "हिं" },
] as const;

export type SiteLang = (typeof SITE_LANGS)[number]["code"];

export const DEFAULT_SITE_LANG: SiteLang = "en";

export function normalizeSiteLang(v: unknown): SiteLang {
  if (typeof v === "string") {
    const c = v.trim().toLowerCase().slice(0, 2);
    if ((SITE_LANGS as readonly { code: string }[]).some((l) => l.code === c)) {
      return c as SiteLang;
    }
  }
  return DEFAULT_SITE_LANG;
}

/** BCP-47 tag written to <html lang>. */
export const SITE_LANG_LOCALE: Record<SiteLang, string> = {
  en: "en-IN",
  hi: "hi-IN",
};
