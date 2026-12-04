"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  DEFAULT_SITE_LANG,
  SITE_LANG_LOCALE,
  SITE_LANG_STORAGE,
  normalizeSiteLang,
  type SiteLang,
} from "@/dictionaries/site-languages";
import { getSiteDict, type SiteDict } from "@/dictionaries/site-ui";

// Site-wide EN/हिंदी switcher for the chrome built in the ICAR phase
// (utility bar + footer). Unlike the /farmers provider there is NO reload and
// no cookie read: the root layout must stay static (a header/cookie read there
// would force every route dynamic and break the ISR/static posture). The value
// lives in localStorage behind useSyncExternalStore — the server snapshot is
// always English, so SSRHTML stays English and React swaps in the saved
// choice right after hydration: a brief flash, the accepted trade-off.

// — localStorage-backed external store —
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  // Cross-tab sync: another tab switching the language updates this one.
  const onStorage = (e: StorageEvent) => {
    if (e.key === SITE_LANG_STORAGE) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): SiteLang {
  try {
    return normalizeSiteLang(localStorage.getItem(SITE_LANG_STORAGE));
  } catch {
    return DEFAULT_SITE_LANG; // private mode — English default
  }
}

function getServerSnapshot(): SiteLang {
  return DEFAULT_SITE_LANG;
}

// — context —
type SiteLangCtx = {
  lang: SiteLang;
  dict: SiteDict;
  setLang: (l: SiteLang) => void;
};

const Ctx = createContext<SiteLangCtx>({
  lang: DEFAULT_SITE_LANG,
  dict: getSiteDict(DEFAULT_SITE_LANG),
  setLang: () => {},
});

export function useSiteLanguage(): SiteLangCtx {
  return useContext(Ctx);
}

export default function SiteLanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Keep <html lang> in sync with the store — external system driven by state.
  useEffect(() => {
    document.documentElement.lang = SITE_LANG_LOCALE[lang];
  }, [lang]);

  const setLang = useCallback((next: SiteLang) => {
    const code = normalizeSiteLang(next);
    try {
      localStorage.setItem(SITE_LANG_STORAGE, code);
    } catch {
      /* private mode — switch still applies for this visit */
    }
    listeners.forEach((notify) => notify());
  }, []);

  const value = useMemo<SiteLangCtx>(
    () => ({ lang, dict: getSiteDict(lang), setLang }),
    [lang, setLang]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
