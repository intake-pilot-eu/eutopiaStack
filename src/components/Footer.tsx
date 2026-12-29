"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LanguageSwitcher, ThemeToggle } from "./Controls";
import { Logo } from "./Logo";

export function Footer() {
  const { t } = useLanguage();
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
