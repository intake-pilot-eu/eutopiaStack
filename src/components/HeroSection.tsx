"use client";

import { AnimatePresence, useScroll, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { Magnetic, MaskedWords, RollLabel } from "./kinetic";
import { SceneLayer } from "./SceneLayer";

const TICK_MS = 2600;

/** The first screen: who we are, below the lit needle of the Palace of Culture. */
export function HeroSection() {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const words = t.hero.ticker;
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const rise = useTransform(scrollYProgress, [0, 1], ["0vh", "-14vh"]);
  const fade = useTransform(scrollYProgress, [0.4, 0.85], [1, 0]);
  const cue = useTransform(scrollYProgress, [0, 0.12], [1, 0]);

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
      <section ref={section} id="top" className="flight -mt-[72px] h-[150svh] lite:h-auto">
        <div className="flight-panel scrim-up scrim-side justify-end">
          <m.div
            style={{ y: rise, opacity: fade }}
            className="shell pb-3 focus-within:opacity-100! wide:pb-[3svh] lite:opacity-100! lite:transform-none!"
          >
            <div className="wide:max-w-[52%] lite:max-w-none">
              <p className="mb-3 flex items-center gap-3 text-sm font-semibold leading-snug md:mb-5 md:text-base">
                <span aria-hidden="true" className="relative grid size-2.5 shrink-0 place-items-center">
                  <span className="pulse-ring absolute inset-0 rounded-full bg-ok" />
                  <span className="relative size-2.5 rounded-full bg-ok" />
                </span>
                {t.hero.badge}
              </p>
              <h1 className="display max-w-[15ch] text-[clamp(2.1rem,min(4.6vw,8.4svh),4.6rem)] low:max-w-none low:text-[1.75rem]">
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

              <p className="tour-rest mt-3 max-w-[52ch] leading-snug max-md:text-base snug:hidden low:hidden wide:mt-4 wide:text-lg wide:leading-snug">
                {t.hero.sub}
              </p>

              <div className="tour-rest mt-4 flex flex-wrap items-center gap-x-7 gap-y-2 wide:mt-6">
                <Magnetic>
                  <LinkButton href="#quote">
                    <RollLabel>{t.hero.ctaQuote}</RollLabel>
                    <ArrowRight className="size-[18px]" aria-hidden="true" />
                  </LinkButton>
                </Magnetic>
                <a href="#capabilities" className="group inline-flex min-h-11 items-center gap-2.5 font-semibold">
                  <span className="border-b-2 border-current pb-0.5">{t.hero.ctaCapabilities}</span>
                  <ArrowDown className="size-5 transition-transform duration-300 group-hover:translate-y-1" aria-hidden="true" />
                </a>
              </div>
            </div>
            <dl className="tour-rest mt-5 grid grid-cols-[repeat(4,auto)] justify-between gap-x-3 border-t border-ink/25 pt-3 low:hidden wide:mt-[4svh] wide:grid-cols-4 wide:pt-4">
              {t.hero.metrics.map((metric) => (
                <div key={metric.label} className="flex flex-col-reverse justify-end">
                  <dt className="text-[0.75rem] leading-tight md:text-[0.9375rem]">{metric.label}</dt>
                  <dd className="title whitespace-nowrap text-[clamp(0.8125rem,3.4vw,0.95rem)] md:text-[clamp(1.2rem,1.9vw,1.75rem)] tabular-nums">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
            <m.p
              aria-hidden="true"
              style={{ opacity: cue }}
              className="tour-rest mt-3 flex items-center justify-center gap-2.5 text-sm font-semibold snug:hidden low:hidden lite:hidden wide:mt-[2.4svh]"
            >
              <span className="scroll-cue" />
              {t.hero.scroll}
            </m.p>
          </m.div>
        </div>
      </section>
    </>
  );
}
