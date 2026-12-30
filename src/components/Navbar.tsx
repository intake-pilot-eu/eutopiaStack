"use client";

import { AudioLines, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { LanguageSwitcher, ThemeToggle } from "./Controls";
import { replayTour } from "./GuidedTourController";
import { Magnetic, RollLabel } from "./kinetic";
import { Logo } from "./Logo";

export function Navbar() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const links = [
    { href: "#work", label: t.nav.work },
    { href: "#capabilities", label: t.nav.capabilities },
    { href: "#process", label: t.nav.process },
    { href: "#quote", label: t.nav.quote },
    { href: "#faq", label: t.nav.faq },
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
    <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/65 backdrop-blur-lg">
      <a
        href="#content"
        className="absolute left-4 top-3 z-10 -translate-y-24 rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent focus:translate-y-0"
      >
        {t.nav.skip}
      </a>
      <div className="shell flex h-[72px] items-center justify-between gap-4">
        <a href="#top" aria-label={t.nav.home} className="rounded-md">
          <Logo />
        </a>

        <nav aria-label={t.nav.label} className="hidden xl:block">
          <ul className="flex items-center gap-7">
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
          <button
            type="button"
            onClick={replayTour}
            aria-label={t.nav.replay}
            title={t.nav.replay}
            className="hidden h-10 min-w-10 items-center justify-center gap-2 rounded-lg border border-line px-2.5 text-[0.9375rem] font-medium transition-colors hover:border-field sm:flex"
          >
            <AudioLines className="size-[18px] text-ok" aria-hidden="true" />
            <span className="hidden min-[1500px]:inline">{t.nav.replay}</span>
          </button>
          <LanguageSwitcher className="hidden sm:flex" />
          <ThemeToggle />
          <Magnetic className="hidden md:block">
            <LinkButton href="#quote" className="min-h-10! whitespace-nowrap px-4! py-2! text-[0.9375rem]!">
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

      <div
        id="mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-b border-line bg-bg xl:hidden"
      >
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
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                replayTour();
              }}
              className="flex min-h-12 items-center gap-2 rounded-lg border border-line px-4 font-semibold sm:hidden"
            >
              <AudioLines className="size-5 text-ok" aria-hidden="true" />
              {t.nav.replay}
            </button>
            <LinkButton href="#quote" onClick={() => setOpen(false)} className="grow md:hidden">
              {t.nav.cta}
            </LinkButton>
          </div>
        </nav>
      </div>
    </header>
  );
}
