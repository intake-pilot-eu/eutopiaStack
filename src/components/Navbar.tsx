"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { LanguageSwitcher, ThemeToggle } from "./Controls";
import { Magnetic, RollLabel } from "./kinetic";
import { Logo } from "./Logo";

/** Pages other than the home page pass base="/" so that the section links lead back to it. */
export function Navbar({ base = "" }: { base?: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const links = [
    { href: `${base}#work`, label: t.nav.work },
    { href: `${base}#capabilities`, label: t.nav.capabilities },
    { href: `${base}#process`, label: t.nav.process },
    { href: `${base}#quote`, label: t.nav.quote },
    { href: `${base}#faq`, label: t.nav.faq },
  ];

  useEffect(() => {
    if (!open) return;
    const wide = matchMedia("(min-width: 1280px)");
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const close = () => setOpen(false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <a
        href="#content"
        className="absolute left-4 top-3 z-10 -translate-y-24 rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent focus:translate-y-0"
      >
        {t.nav.skip}
      </a>
      <div className="shell flex h-[72px] items-center justify-between gap-4">
        <a href={`${base}#top`} aria-label={t.nav.home} className="rounded-md">
          <Logo />
        </a>

        <nav aria-label={t.nav.label} className="hidden xl:block">
          <ul className="flex items-center gap-6">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="group relative block whitespace-nowrap py-2 text-[0.9375rem] font-medium">
                  <RollLabel>{link.label}</RollLabel>
                  <span className="absolute inset-x-0 bottom-1 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-300 group-hover:scale-x-100" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher className="hidden sm:flex" />
          <ThemeToggle />
          <Magnetic className="hidden md:block">
            <LinkButton href={`${base}#quote`} className="min-h-10! whitespace-nowrap px-4! py-2! text-[0.9375rem]!">
              <RollLabel>{t.nav.cta}</RollLabel>
            </LinkButton>
          </Magnetic>
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            onClick={() => setOpen((value) => !value)}
            className="grid size-10 place-items-center rounded-lg border border-line xl:hidden"
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="mobile-menu" hidden={!open} className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-b border-line bg-bg xl:hidden">
        <nav aria-label={t.nav.label} className="shell py-6">
          <ul>
            {links.map((link) => (
              <li key={link.href} className="border-b border-line">
                <a href={link.href} onClick={() => setOpen(false)} className="title block py-4 text-2xl">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <LanguageSwitcher className="sm:hidden" />
            <LinkButton href={`${base}#quote`} onClick={() => setOpen(false)} className="grow md:hidden">
              {t.nav.cta}
            </LinkButton>
          </div>
        </nav>
      </div>
    </header>
  );
}
