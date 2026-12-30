"use client";

import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowDown, ArrowRight, MousePointer2, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { Magnetic, MaskedWords, RollLabel } from "./kinetic";
import { Metrics } from "./Metrics";
import { SceneLayer } from "./SceneLayer";
import { StackVisual } from "./StackVisual";

const TICK_MS = 2600;

/** The first screen: who we are, beside the 3D city that stays behind the whole page. */
export function HeroSection() {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const words = t.hero.ticker;

  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % words.length);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [paused, words.length]);

  return (
    <>
      <SceneLayer paused={paused} />
      <section
        id="top"
        data-view="hero"
        className="page-content relative z-10 -mt-[72px] flex min-h-svh scroll-mt-0 flex-col justify-end pt-[72px] md:justify-center tall:pb-0 lite:pt-[112px]"
      >
        <div className="shell tall:my-auto lite:grid lite:items-center lite:gap-12 lite:lg:grid-cols-[1.4fr_1fr]">
          <div className="md:max-w-[52%] lite:max-w-none">
            <p className="mb-4 flex items-center gap-3 text-sm font-semibold leading-snug md:mb-6 md:text-base">
              <span aria-hidden="true" className="relative grid size-2.5 shrink-0 place-items-center">
                <span className="pulse-ring absolute inset-0 rounded-full bg-ok" />
                <span className="relative size-2.5 rounded-full bg-ok" />
              </span>
              {t.hero.badge}
            </p>
            <h1 className="display text-[clamp(2.1rem,4vw,3.9rem)]">
              <MaskedWords text={t.hero.headline} onLoad />
            </h1>

            <div className="title mt-4 flex items-center gap-3 text-[clamp(1.2rem,2.2vw,1.8rem)] md:mt-6">
              <p className="sr-only">{`${t.hero.tickerLead} ${words.join(", ")}.`}</p>
              <p aria-hidden="true" className="flex flex-wrap gap-x-[0.3em]">
                <span>{t.hero.tickerLead}</span>
                <span className="relative inline-grid h-[1.3em] overflow-hidden text-accent">
                  {/* The longest word holds the width, so nothing shifts between words. */}
                  {words.map((word) => (
                    <span key={word} className="invisible col-start-1 row-start-1 whitespace-nowrap">
                      {word}
                    </span>
                  ))}
                  <AnimatePresence initial={false}>
                    <m.span
                      key={words[index]}
                      className="col-start-1 row-start-1 whitespace-nowrap"
                      initial={{ y: "110%" }}
                      animate={{ y: "0%" }}
                      exit={{ y: "-110%" }}
                      transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
                    >
                      {words[index]}
                    </m.span>
                  </AnimatePresence>
                </span>
              </p>
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? t.hero.play : t.hero.pause}
                title={paused ? t.hero.play : t.hero.pause}
                className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink motion-reduce:hidden"
              >
                {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
              </button>
            </div>

            <p className="mt-5 hidden max-w-[44ch] text-[1.0625rem] text-muted md:block lite:block">{t.hero.sub}</p>

            <div className="mt-6 flex flex-wrap gap-3 md:mt-7">
              <Magnetic>
                <LinkButton href="#quote">
                  <RollLabel>{t.hero.ctaQuote}</RollLabel>
                  <ArrowRight className="size-[18px]" aria-hidden="true" />
                </LinkButton>
              </Magnetic>
              <Magnetic className="hidden sm:block">
                <LinkButton href="#capabilities" variant="secondary">
                  <RollLabel>{t.hero.ctaCapabilities}</RollLabel>
                  <ArrowDown className="size-[18px]" aria-hidden="true" />
                </LinkButton>
              </Magnetic>
            </div>
          </div>
          <div className="mx-auto hidden w-full max-w-[460px] lite:block lg:max-w-none">
            <StackVisual active={index} labels={t.hero.layers} />
          </div>
        </div>
        <p
          aria-hidden="true"
          className="pointer-hint absolute bottom-6 right-6 hidden items-center gap-2 text-sm font-medium text-muted md:pointer-fine:flex tall:bottom-[132px] lite:hidden"
        >
          <MousePointer2 className="size-4" />
          {t.hero.hint}
        </p>
        <Metrics className="mt-8 tall:mt-0" />
      </section>
    </>
  );
}
