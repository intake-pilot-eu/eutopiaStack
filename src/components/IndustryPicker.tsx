"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { Rise, SectionHeader } from "./kinetic";

const loading = () => <div className="min-h-[520px]" />;
const DEMOS = {
  clinic: dynamic(() => import("./IndustryDemos").then((file) => file.WaitingListDemo), { loading }),
  food: dynamic(() => import("./IndustryDemos").then((file) => file.DirectOrderDemo), { loading }),
  solar: dynamic(() => import("./IndustryDemos").then((file) => file.PriceRangeDemo), { loading }),
};
const INDUSTRIES = ["clinic", "food", "solar"] as const;
const SHAPES = { clinic: "cross", food: "bowl", solar: "house" } as const;

export function IndustryPicker() {
  const { t, lang } = useLanguage();
  const copy = t.industries;
  const [active, setActive] = useState<(typeof INDUSTRIES)[number]>("clinic");
  const Demo = DEMOS[active];

  return (
    <section id="industries" className="border-b border-line">
      <SectionHeader title={copy.title} intro={copy.intro} shape={SHAPES[active]} />
      <div className="border-t border-line bg-bg py-12 md:pb-28">
        <div className="shell">
          <div role="group" aria-label={copy.title} className="grid border-t border-line md:grid-cols-3 md:gap-x-8 md:border-t-0">
            {INDUSTRIES.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={active === id}
                onClick={() => setActive(id)}
                className="group flex flex-col border-b border-line py-4 text-left md:border-b-0 md:border-t-4 md:pt-5 md:transition-colors md:hover:border-field md:aria-pressed:border-accent"
              >
                <span className="title text-2xl text-muted transition-colors group-hover:text-ink group-aria-pressed:text-ink">
                  {copy[id].name}
                </span>
                <span className="mt-1.5 leading-snug text-muted">{copy[id].problem}</span>
              </button>
            ))}
          </div>

          <Rise className="mt-8">
            <div className="slab overflow-hidden rounded-xl border border-field bg-bg">
              <p className="max-w-[72ch] p-5 text-lg md:p-7">{copy[active].fix}</p>
              <Demo key={`${active}${lang === "pl"}`} />
            </div>
          </Rise>

          <div className="mt-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <p className="text-[0.9375rem] text-muted">{copy.note}</p>
            <LinkButton href="#quote" variant="secondary" className="shrink-0">
              {copy.cta}
              <ArrowRight className="size-[18px]" aria-hidden="true" />
            </LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}
