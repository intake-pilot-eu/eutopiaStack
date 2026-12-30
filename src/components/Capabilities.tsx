"use client";

import { Braces, Gauge, Rocket } from "lucide-react";
import { useTour } from "@/lib/tour";
import { useLanguage } from "@/providers/LanguageProvider";
import { SectionTitle, Tilt } from "./kinetic";

const ICONS = [Gauge, Braces, Rocket];

/** What we do, beside the city with its three layers pulled apart. */
export function Capabilities() {
  const { t } = useLanguage();
  const { stage, step, run } = useTour();
  return (
    <section
      id="capabilities"
      data-view="layers"
      className="flex min-h-svh items-center py-16 max-md:pt-[47svh] lite:min-h-0 lite:pt-16 lite:max-md:pt-16"
    >
      <div className="shell">
        <div className="md:ml-auto md:max-w-[54%] lite:max-w-none">
          <SectionTitle key={run} title={t.capabilities.title} intro={t.statement} />
          <ol className="mt-7 grid gap-3 lite:lg:grid-cols-3">
            {t.capabilities.items.map((item, i) => {
              const Icon = ICONS[i];
              return (
                <li key={item.title}>
                  <Tilt className="h-full">
                    <div
                      className={`glass flex h-full gap-4 rounded-2xl p-5 [transform-style:preserve-3d] transition-[border-color,box-shadow] duration-500 ${stage === 1 && step === i ? "lit" : ""}`}
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-on-accent [transform:translateZ(34px)]">
                        <Icon className="size-6" aria-hidden="true" />
                      </span>
                      <div className="[transform:translateZ(20px)]">
                        <h3 className="title text-xl">{item.title}</h3>
                        <p className="mt-1 leading-snug text-muted">{item.body}</p>
                      </div>
                    </div>
                  </Tilt>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
