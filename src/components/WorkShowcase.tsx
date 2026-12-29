"use client";

import { useInView } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowUpRight, Check } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState, type ComponentType } from "react";
import { fill, type Dictionary } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { SectionHeader, Tilt } from "./kinetic";

type ProjectId = keyof Dictionary["work"]["items"];
type Category = Exclude<keyof Dictionary["work"]["filters"], "all">;
type Project = { id: ProjectId; name: string; category: Category; stack: string; Mockup: ComponentType };

const loading = () => <div className="h-[400px] bg-surface" />;
const FinOps = dynamic(() => import("./WorkMockups").then((file) => file.FinOpsMockup), { loading });
const Klinika = dynamic(() => import("./WorkMockups").then((file) => file.KlinikaMockup), { loading });
const Veloce = dynamic(() => import("./WorkMockups").then((file) => file.VeloceMockup), { loading });
const Topola = dynamic(() => import("./ConceptMockups").then((file) => file.TopolaMockup), { loading });
const Szczaw = dynamic(() => import("./ConceptMockups").then((file) => file.SzczawMockup), { loading });
const Kargoria = dynamic(() => import("./ConceptMockups").then((file) => file.KargoriaMockup), { loading });
const Lekcjo = dynamic(() => import("./ConceptMockups").then((file) => file.LekcjoMockup), { loading });
const Dachowatt = dynamic(() => import("./ConceptMockups").then((file) => file.DachowattMockup), { loading });

const PROJECTS: Project[] = [
  { id: "finops", name: "FinOps Flow", category: "app", stack: "Next.js, TypeScript, PostgreSQL", Mockup: FinOps },
  { id: "klinika", name: "Klinika Wilanów", category: "website", stack: "Next.js, TypeScript, Headless CMS", Mockup: Klinika },
  { id: "veloce", name: "Veloce Gear EU", category: "store", stack: "Next.js, TypeScript, Stripe", Mockup: Veloce },
  { id: "topola", name: "Topola 9", category: "website", stack: "Next.js, TypeScript, Headless CMS", Mockup: Topola },
  { id: "szczaw", name: "Szczaw & Miód", category: "website", stack: "Next.js, TypeScript, Headless CMS", Mockup: Szczaw },
  { id: "kargoria", name: "Kargoria", category: "app", stack: "Next.js, TypeScript, PostgreSQL", Mockup: Kargoria },
  { id: "lekcjo", name: "Lekcjo", category: "app", stack: "Next.js, TypeScript, PostgreSQL, Stripe", Mockup: Lekcjo },
  { id: "dachowatt", name: "Dachowatt", category: "website", stack: "Next.js, TypeScript", Mockup: Dachowatt },
];

const FILTERS = ["all", "website", "app", "store"] as const;

/** On phones, the rest wait behind a button so that the page stays short. */
const PHONE_LIMIT = 4;

/** Full-width cards keep the two-column grid free of gaps. */
function isWide(index: number, count: number) {
  if (count % 2 === 1) return index === 0;
  return count === 8 && (index === 0 || index === 5);
}

/** Loads the interface shortly before the card scrolls into view. The fixed height prevents layout shifts. */
function CardPreview({ Mockup }: { Mockup: ComponentType }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, margin: "600px 0px" });
  return (
    <div ref={ref} className="slab h-[300px] overflow-hidden rounded-xl border border-line bg-surface md:h-[400px]">
      {near && (
        <div inert aria-hidden="true" className="transition-transform duration-500 ease-out group-hover:scale-[1.025]">
          <Mockup />
        </div>
      )}
    </div>
  );
}

export function WorkShowcase() {
  const { t } = useLanguage();
  const [openId, setOpenId] = useState<ProjectId | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [showAll, setShowAll] = useState(false);
  const open = PROJECTS.find((project) => project.id === openId);
  const openCopy = open && t.work.items[open.id];
  const projects = PROJECTS.filter((project) => filter === "all" || project.category === filter);

  return (
    <section id="work">
      <SectionHeader title={t.work.title} intro={t.work.intro} shape="browser" />
      <div className="border-t border-line bg-bg pb-24 pt-10 md:pb-32">
        <div className="shell">
          <div role="group" aria-label={t.work.filter} className="mb-10 flex flex-wrap gap-2">
            {FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className="min-h-11 rounded-lg border border-line px-4 font-semibold text-muted transition-colors hover:border-field hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
              >
                {t.work.filters[key]}
              </button>
            ))}
          </div>

          <ul className="grid gap-x-8 gap-y-14 lg:grid-cols-2">
            {projects.map(({ id, name, Mockup }, i) => {
              const copy = t.work.items[id];
              const wide = isWide(i, projects.length);
              return (
                <m.li
                  key={id}
                  className={`reveal group relative ${i >= PHONE_LIMIT && !showAll ? "max-md:hidden" : ""} ${wide ? "lg:col-span-2 lg:grid lg:grid-cols-[1.7fr_1fr] lg:items-end lg:gap-8" : ""}`}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <Tilt>
                    <CardPreview Mockup={Mockup} />
                  </Tilt>

                  <div className={wide ? "mt-9 lg:mt-0" : "mt-9"}>
                    <p className="relative mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 bg-bg text-sm">
                      <span className="rounded-md border border-field px-2.5 py-0.5 font-semibold">{t.work.concept}</span>
                      <span className="text-muted">{copy.industry}</span>
                    </p>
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

          {!showAll && projects.length > PHONE_LIMIT && (
            <Button variant="secondary" onClick={() => setShowAll(true)} className="mt-12 w-full md:hidden">
              {fill(t.work.showAll, { n: String(projects.length) })}
            </Button>
          )}
        </div>
      </div>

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
