"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { LANGS, translations, type Dictionary, type Lang } from "@/lib/translations";

type LanguageContextValue = { lang: Lang; t: Dictionary; setLang: (lang: Lang) => void };

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const home = usePathname() === "/";

  // The boot script in layout.tsx has already picked the language and left it on window.__boot.
  useLayoutEffect(() => {
    const picked = window.__boot?.lang;
    if (picked && LANGS.includes(picked)) {
      document.documentElement.lang = picked;
      setLangState(picked);
    }
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.lang === lang) root.removeAttribute("data-boot");
    // Other pages set their own title.
    if (!home) return;
    const setMeta = () => {
      document.title = translations[lang].meta.title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", translations[lang].meta.description);
    };
    setMeta();
    // Next.js writes its own title once hydration ends, so set ours again after that.
    const timer = setTimeout(setMeta, 300);
    return () => clearTimeout(timer);
  }, [lang, home]);

  const setLang = useCallback((next: Lang) => {
    document.documentElement.lang = next;
    setLangState(next);
    try {
      localStorage.setItem("lang", next);
    } catch {
      // Storage can be blocked. The choice then lasts for this visit only.
    }
  }, []);

  const value = useMemo(() => ({ lang, t: translations[lang], setLang }), [lang, setLang]);
  return <LanguageContext value={value}>{children}</LanguageContext>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used inside LanguageProvider");
  return value;
}
