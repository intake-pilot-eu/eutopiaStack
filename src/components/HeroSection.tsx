"use client";

import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { Magnetic, MaskedWords, RollLabel } from "./kinetic";
import { Scene } from "./Scene";
import { StageLayer } from "./StageLayer";

const TICK_MS = 2600;

/** The first screen: who we are, in the sky over Warsaw. */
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
      <StageLayer paused={paused} />
      <Scene scene="warsaw" id="top" tone="dark" first className="justify-end">
        <div className="shell grid gap-7 pb-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-12 md:pb-[6svh]">
          <div>
            <p className="mb-3 flex items-center gap-3 text-sm font-semibold leading-snug md:mb-5 md:text-base">
              <span aria-hidden="true" className="relative grid size-2.5 shrink-0 place-items-center">
                <span className="pulse-ring absolute inset-0 rounded-full bg-ok" />
                <span className="relative size-2.5 rounded-full bg-ok" />
              </span>
              {t.hero.badge}
            </p>
            <h1 className="display max-w-[15ch] text-[clamp(2.1rem,4.4vw,4.4rem)] low:max-w-none low:text-[1.75rem]">
              <MaskedWords text={t.hero.headline} onLoad />
            </h1>

            <div className="title mt-3 flex items-center gap-3 text-[clamp(1.2rem,2vw,1.7rem)] md:mt-5">
              <p className="sr-only">{`${t.hero.tickerLead} ${words.join(", ")}.`}</p>
              <p aria-hidden="true" className="flex flex-wrap gap-x-[0.3em]">
                <span>{t.hero.tickerLead}</span>
                <span className="relative inline-grid h-[1.3em] overflow-hidden">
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
                className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-ink hover:text-bg motion-reduce:hidden"
              >
                {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
              </button>
            </div>

            <div className="tour-rest mt-5 flex flex-wrap items-center gap-x-7 gap-y-2 md:mt-7">
              <Magnetic>
                <LinkButton href="#quote">
                  <RollLabel>{t.hero.ctaQuote}</RollLabel>
                  <ArrowRight className="size-[18px]" aria-hidden="true" />
                </LinkButton>
              </Magnetic>
              <a href="#work" className="group inline-flex min-h-11 items-center gap-2.5 font-semibold">
                <span className="border-b-2 border-current pb-0.5">{t.hero.ctaWork}</span>
                <ArrowDown className="size-5 transition-transform duration-300 group-hover:translate-y-1" aria-hidden="true" />
              </a>
            </div>
          </div>
          <dl className="tour-rest low:hidden grid grid-cols-4 gap-x-4 md:grid-cols-[auto_auto] md:gap-x-10 md:gap-y-5">
            {t.hero.metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col-reverse justify-end">
                <dt className="text-[0.75rem] leading-tight md:text-[0.9375rem]">{metric.label}</dt>
                <dd className="title whitespace-nowrap text-[clamp(0.8125rem,3.4vw,0.95rem)] md:text-[clamp(1.2rem,1.9vw,1.75rem)] tabular-nums">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Scene>
    </>
  );
}
