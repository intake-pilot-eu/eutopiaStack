"use client";

import { useScroll, useSpring } from "framer-motion";
import * as m from "framer-motion/m";
import { useRef } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { SectionHeader } from "./kinetic";

export function SprintProcess() {
  const { t } = useLanguage();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.6"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section id="process" className="border-t border-line">
      <SectionHeader title={t.process.title} intro={t.process.intro} shape="stairs" />
      <div className="bg-bg pb-24 pt-10 md:pb-28 lg:pt-0">
        <div className="shell max-lg:pt-0">
          {" "}
          <div className="relative">
            <div aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-1 bg-line lg:bottom-auto lg:right-0 lg:h-1 lg:w-full">
              <m.div className="size-full origin-top bg-accent lg:hidden" style={{ scaleY: progress }} />
              <m.div className="hidden size-full origin-left bg-accent lg:block" style={{ scaleX: progress }} />
            </div>
            <ol ref={ref} className="grid gap-12 pl-8 lg:grid-cols-[1fr_1.5fr_1.15fr_1.15fr] lg:gap-10 lg:pl-0 lg:pt-10">
              {t.process.steps.map((step, i) => (
                <li key={step.title} className="flex flex-col">
                  <p className={`title text-[clamp(1.75rem,2.6vw,2.25rem)] ${i === 3 ? "text-ok" : "text-accent"}`}>{step.when}</p>
                  <h3 className="title mt-3 text-xl">{step.title}</h3>
                  <p className="mt-2 text-muted">{step.body}</p>
                  <p className="mt-5 leading-snug lg:mt-auto lg:pt-6">
                    <span className="block text-[0.9375rem] text-muted">{t.process.get}</span>
                    <span className="font-semibold">{step.get}</span>
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
