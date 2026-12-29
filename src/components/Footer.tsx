"use client";

import { useEffect, useState } from "react";
import { policies } from "@/lib/privacy";
import { CONTACT_EMAIL, PRIVACY_READY } from "@/lib/site-config";
import { useLanguage } from "@/providers/LanguageProvider";
import { LanguageSwitcher, ThemeToggle } from "./Controls";
import { Logo } from "./Logo";

export function Footer() {
  const { t, lang } = useLanguage();
  // The page is built once and served for months, so the current year is set in the browser.
  const [year, setYear] = useState(2026);
  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <footer className="border-t border-line bg-surface">
      <div className="shell flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between">
        <div>
          <Logo />
          <p className="mt-4 text-muted">
            {t.footer.location}
            <br />
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
        <div className="flex flex-col gap-4 md:items-end">
          <div className="flex gap-2.5">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <p className="text-[0.9375rem] text-muted">
            © {year} Eutopia Stack. {t.footer.rights}
            {PRIVACY_READY && (
              <a href="/privacy" className="ml-3 font-semibold text-ink underline underline-offset-4">
                {policies[lang].link}
              </a>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
