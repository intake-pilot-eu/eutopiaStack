"use client";

import * as m from "framer-motion/m";
import { ArrowUpRight, Check } from "lucide-react";
import { useState, type ComponentType } from "react";
import type { Dictionary } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Dialog } from "./Dialog";
import { SectionHeader } from "./kinetic";
import { FinOpsMockup, KlinikaMockup, VeloceMockup } from "./WorkMockups";

type ProjectId = keyof Dictionary["work"]["items"];
type Project = { id: ProjectId; name: string; stack: string; Mockup: ComponentType };

const PROJECTS: Project[] = [
  { id: "finops", name: "FinOps Flow", stack: "Next.js, TypeScript, PostgreSQL", Mockup: FinOpsMockup },
  { id: "klinika", name: "Klinika Wilanów", stack: "Next.js, TypeScript, Headless CMS", Mockup: KlinikaMockup },
  { id: "veloce", name: "Veloce Gear EU", stack: "Next.js, TypeScript, Stripe", Mockup: VeloceMockup },
];

export function WorkShowcase() {
  const { t } = useLanguage();
  const [openId, setOpenId] = useState<ProjectId | null>(null);
  const open = PROJECTS.find((project) => project.id === openId);
  const openCopy = open && t.work.items[open.id];

  return (
    <section id="work" className="shell pb-24 md:pb-36">
      <SectionHeader title={t.work.title} intro={t.work.intro} />

      <ul className="grid gap-x-8 gap-y-14 lg:grid-cols-2">
        {PROJECTS.map(({ id, name, Mockup }, i) => {
          const copy = t.work.items[id];
          return (
            <m.li
              key={id}
              className={`reveal group relative ${i === 0 ? "lg:col-span-2 lg:grid lg:grid-cols-[1.7fr_1fr] lg:items-end lg:gap-8" : ""}`}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <div className="h-[340px] overflow-hidden rounded-xl border border-line md:h-[400px]">
                <div inert aria-hidden="true" className="transition-transform duration-500 ease-out group-hover:scale-[1.025]">
                  <Mockup />
                </div>
              </div>

              <div className={i === 0 ? "mt-6 lg:mt-0" : "mt-6"}>
                <p className="relative mb-3 inline-block rounded-md border border-field bg-bg px-2.5 py-0.5 text-sm font-semibold">{t.work.concept}</p>
                <h3 className="title text-[clamp(1.6rem,2.6vw,2.1rem)]">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setOpenId(id)}
                    className="bg-[linear-gradient(var(--accent),var(--accent))] bg-[length:0%_2px] bg-[position:0_100%] bg-no-repeat text-left transition-[background-size] duration-300 after:absolute after:inset-0 group-hover:bg-[length:100%_2px]"
                  >
                    {name}
                    <span className="sr-only">. {t.work.open}</span>
                  </button>
                </h3>
                <p className="mt-2 font-medium leading-snug">{copy.kind}</p>
                <p className="mt-3 text-muted">{copy.summary}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.9375rem]">
                  <span className="font-semibold text-ok">{copy.sprint}</span>
                  <span className="text-muted">{copy.type}</span>
                  <span aria-hidden="true" className="ml-auto inline-flex items-center gap-1.5 font-semibold text-accent">
                    {t.work.open}
                    <ArrowUpRight className="size-[18px] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </m.li>
          );
        })}
      </ul>

      <Dialog
        wide
        open={Boolean(open)}
        onClose={() => setOpenId(null)}
        title={open ? `${open.name} (${t.work.concept})` : ""}
        intro={openCopy?.kind}
        closeLabel={t.work.close}
      >
        {open && openCopy && (
          <>
            <div className="overflow-hidden rounded-xl border border-line">
              <open.Mockup />
            </div>
            <p className="mt-3 text-sm text-muted">{t.work.sample}</p>
            <div className="mt-8 grid gap-8 md:grid-cols-[1.3fr_1fr] md:gap-14">
              <div>
                <p className="text-lg">{openCopy.summary}</p>
                <h3 className="mt-6 font-semibold">{t.work.built}</h3>
                <ul className="mt-3 space-y-2">
                  {openCopy.built.map((item) => (
                    <li key={item} className="flex gap-3">
                      <Check className="mt-1 size-[18px] shrink-0 text-ok" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <dl className="self-start border-t border-line">
                {[
                  [t.work.type, openCopy.type],
                  [t.work.sprint, openCopy.sprint],
                  [t.work.stack, open.stack],
                ].map(([label, value]) => (
                  <div key={label} className="border-b border-line py-3.5">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </>
        )}
      </Dialog>
    </section>
  );
}
