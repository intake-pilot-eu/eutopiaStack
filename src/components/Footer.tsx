"use client";

import { useEffect, useState } from "react";
import { CONTACT_EMAIL } from "@/lib/site-config";
import { useLanguage } from "@/providers/LanguageProvider";
import { LanguageSwitcher, ThemeToggle } from "./Controls";
import { Logo } from "./Logo";

export function Footer() {
  const { t } = useLanguage();
  // The page is built once and served for months, so the current year is set in the browser.
  const [year, setYear] = useState(2026);
  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <footer className="relative z-10 border-t border-line bg-bg/80 backdrop-blur-xl">
      <div className="shell flex flex-col gap-6 py-8 md:flex-row md:items-end md:justify-between">
        <div>
          <Logo />
          <p className="mt-4 text-muted">
            {t.footer.location}
            <br />
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
            >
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
          </p>
        </div>
      </div>
    </footer>
  );
}
