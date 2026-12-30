"use client";

import { Braces, Gauge, Rocket } from "lucide-react";
import { useLanguage } from "@/providers/LanguageProvider";
import { SectionHeader, Tilt } from "./kinetic";

const ICONS = [Gauge, Braces, Rocket];

/** Glass cards. They overlap the turning gear behind the page, which shows through them. */
export function Capabilities() {
  const { t } = useLanguage();
  return (
    <section id="capabilities" className="border-t border-line">
      <SectionHeader title={t.capabilities.title} intro={t.capabilities.intro} shape="gear" />
      <div className="shell pb-24 md:-mt-52 md:pb-28 lite:mt-0">
        <ol className="grid gap-6 lg:grid-cols-3">
          {t.capabilities.items.map((item, i) => {
            const Icon = ICONS[i];
            return (
              <li key={item.title}>
                <Tilt className="h-full">
                  <div className="relative h-full [transform-style:preserve-3d]">
                    <div className="absolute inset-0 rounded-2xl border border-ink/20 bg-bg/64 shadow-[0_30px_60px_-24px_rgb(3_6_14/0.5)] backdrop-blur-lg" />
                    <div className="relative flex h-full flex-col p-6 [transform-style:preserve-3d] md:p-7">
                      <div className="flex items-start justify-between [transform:translateZ(44px)]">
                        <span className="grid size-14 place-items-center rounded-xl bg-accent text-on-accent shadow-[0_6px_0_var(--key-edge)]">
                          <Icon className="size-7" aria-hidden="true" />
                        </span>
                        <span className="title text-xl tabular-nums text-muted">{`0${i + 1}`}</span>
                      </div>
                      <h3 className="title mt-8 text-[clamp(1.5rem,2.2vw,1.9rem)] [transform:translateZ(30px)]">{item.title}</h3>
                      <p className="mt-3 text-ink [transform:translateZ(18px)]">{item.body}</p>
                      <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-6 text-[0.9375rem] font-semibold [transform:translateZ(18px)]">
                        {item.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Tilt>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
