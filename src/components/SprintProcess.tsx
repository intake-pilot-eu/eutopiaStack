"use client";

import * as m from "framer-motion/m";
import { useLanguage } from "@/providers/LanguageProvider";
import { SectionTitle } from "./kinetic";
import { usePinnedStep } from "./usePinnedStep";

/** The moments when the route over the streets reaches a marker, see `uReach` in warsaw.ts. */
const MARKS = [0, 0.27, 0.56, 0.9] as const;

/** The four steps of a sprint, below the city from above. The line fills while the route is drawn over the streets. */
export function SprintProcess() {
  const { t } = useLanguage();
  const { ref, step, progress } = usePinnedStep(MARKS);

  return (
    <section ref={ref} id="process" className="flight h-[260svh] lite:h-auto">
      <div className="flight-panel scrim-up justify-end pb-[3svh] wide:pb-[5svh]">
        <div className="shell">
          <SectionTitle title={t.process.title} intro={t.process.intro} className="halo snug:[&>p]:hidden low:[&>p]:hidden" />
          <ol className="relative mt-[2.4svh] grid gap-[1.6svh] pl-5 wide:mt-[4svh] wide:grid-cols-4 wide:gap-8 wide:pl-0 wide:pt-6">
            <li
              aria-hidden="true"
              className="absolute bottom-1 left-0 top-1 w-[3px] rounded-full bg-field/50 wide:inset-x-0 wide:bottom-auto wide:top-0 wide:h-[3px] wide:w-auto"
            >
              <m.span
                className="block size-full origin-top rounded-full bg-linear-to-b from-accent to-ok wide:hidden lite:transform-none!"
                style={{ scaleY: progress }}
              />
              <m.span
                className="hidden size-full origin-left rounded-full bg-linear-to-r from-accent to-ok wide:block lite:transform-none!"
                style={{ scaleX: progress }}
              />
            </li>
            {t.process.steps.map((item, i) => (
              <li key={item.title} aria-current={i === step ? "step" : undefined} className="step">
                <p className="title whitespace-nowrap text-base wide:text-2xl">{item.when}</p>
                <div>
                  <h3 className="font-semibold leading-snug wide:mt-1.5 wide:text-lg wide:leading-snug">{item.title}</h3>
                  <p className="tour-rest text-[0.9375rem] leading-snug text-muted snug:hidden low:hidden wide:mt-1.5">{item.get}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
