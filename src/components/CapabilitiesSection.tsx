"use client";

import { useTour } from "@/lib/tour";
import { useLanguage } from "@/providers/LanguageProvider";
import { SectionTitle } from "./kinetic";
import { usePinnedStep } from "./usePinnedStep";

/** Each card has a third of the orbit, while its part of the tower lights up: the base, the shaft and the crown. */
const MARKS = [0, 0.333, 0.667] as const;

/** What we do: three glass cards that float beside the Palace while the camera circles it. */
export function CapabilitiesSection() {
  const { t } = useLanguage();
  const { run } = useTour();
  const { ref, step } = usePinnedStep(MARKS);

  return (
    <section ref={ref} id="capabilities" className="flight h-[300svh] lite:h-auto">
      <div className="flight-panel justify-end pb-[3svh] wide:justify-center wide:pb-0">
        <div className="shell">
          <div className="wide:ml-auto wide:w-[47%] lite:w-full">
            <SectionTitle key={run} title={t.capabilities.title} className="halo" />
            <ol className="cards mt-[2svh] wide:mt-[3.4svh]">
              {t.capabilities.items.map((item, i) => (
                <li
                  key={item.title}
                  data-state={i === step ? "on" : i < step ? "past" : "next"}
                  style={{ "--turn": i - step } as React.CSSProperties}
                  className="card glass"
                >
                  <div className="card-text grid grid-cols-[2.6rem_1fr] gap-x-3 wide:grid-cols-[3.4rem_1fr] wide:gap-x-4">
                    <span aria-hidden="true" className="display text-3xl tabular-nums text-accent wide:text-4xl">
                      {`0${i + 1}`}
                    </span>
                    <div>
                      <h3 className="title text-xl wide:text-[clamp(1.2rem,2.7svh,1.6rem)]">{item.title}</h3>
                      <p className="mt-1.5 leading-snug text-muted low:hidden">{item.body}</p>
                      <ul className="tour-rest mt-2.5 flex flex-wrap gap-x-5 gap-y-0.5 text-[0.9375rem] font-medium snug:hidden shallow:hidden low:hidden">
                        {item.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
