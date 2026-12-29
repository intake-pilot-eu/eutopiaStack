"use client";

import { AnimatePresence, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { Magnetic, MaskedWords, RollLabel } from "./kinetic";
import { StackVisual } from "./StackVisual";

const TICK_MS = 2600;

export function HeroKinetic() {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const words = t.hero.ticker;

  useEffect(() => {
    if (paused || reduced) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % words.length);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [paused, reduced, words.length]);

  return (
    <section id="top" className="scroll-mt-24">
      <div className="shell grid items-center gap-12 pb-14 pt-10 md:pt-14 lg:grid-cols-[1.4fr_1fr] lg:gap-10">
        <div>
          <p className="mb-7 inline-flex items-center gap-3 rounded-lg border border-line bg-surface py-2 pl-3.5 pr-4 text-[0.9375rem] font-medium leading-snug">
            <span className="relative flex size-2.5 shrink-0">
              <span className="pulse-ring absolute inset-0 rounded-full bg-ok" />
              <span className="relative size-2.5 rounded-full bg-ok" />
            </span>
            {t.hero.badge}
          </p>

          <h1 className="display text-[clamp(2.7rem,5vw,4.5rem)]">
            <MaskedWords text={t.hero.headline} onLoad />
          </h1>

          <div className="title mt-6 flex items-center gap-3 text-[clamp(1.3rem,2.6vw,2rem)] md:mt-8">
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
              className="grid size-8 shrink-0 motion-reduce:hidden place-items-center rounded-md text-muted hover:bg-surface hover:text-ink"
            >
              {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
            </button>
          </div>

          <p className="mt-6 max-w-[58ch] text-lg text-muted">{t.hero.sub}</p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Magnetic>
              <LinkButton href="#quote">
                <RollLabel>{t.hero.ctaQuote}</RollLabel>
                <ArrowRight className="size-[18px]" aria-hidden="true" />
              </LinkButton>
            </Magnetic>
            <Magnetic>
              <LinkButton href="#work" variant="secondary">
                <RollLabel>{t.hero.ctaWork}</RollLabel>
                <ArrowDown className="size-[18px]" aria-hidden="true" />
              </LinkButton>
            </Magnetic>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[460px] lg:max-w-none">
          <StackVisual active={index} labels={t.hero.layers} />
        </div>
      </div>

      <div className="border-y border-line bg-surface">
        <dl className="shell grid grid-cols-2 lg:grid-cols-4">
          {t.hero.metrics.map((metric, i) => (
            <div
              key={metric.label}
              className={`flex flex-col-reverse justify-end py-6 md:py-8 ${i % 2 ? "border-l border-line pl-5 md:pl-8" : "pr-4 lg:pl-8 lg:first:pl-0"} ${i > 1 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
            >
              <dt className="mt-1 text-[0.9375rem] leading-snug text-muted">{metric.label}</dt>
              <dd className="title text-[clamp(1.35rem,3vw,2.25rem)]">{metric.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
