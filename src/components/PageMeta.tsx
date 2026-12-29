"use client";

import { useEffect } from "react";
import { policies } from "@/lib/privacy";
import { useLanguage } from "@/providers/LanguageProvider";

/** Keeps the tab title and description in the chosen language. */
export function PageMeta({ page }: { page: "home" | "privacy" }) {
  const { lang, t } = useLanguage();
  const title = page === "home" ? t.meta.title : `${policies[lang].title} | Eutopia Stack`;
  const description = page === "home" ? t.meta.description : policies[lang].intro;

  useEffect(() => {
    const apply = () => {
      document.title = title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    };
    apply();
    // Next.js writes its own title once hydration ends, so set ours again after that.
    const timer = setTimeout(apply, 300);
    return () => clearTimeout(timer);
  }, [title, description]);

  return null;
}
