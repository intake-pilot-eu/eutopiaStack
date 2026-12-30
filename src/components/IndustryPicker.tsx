"use client";

import { ArrowRight, Pizza, Stethoscope, SunMedium } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

const loading = () => <div className="min-h-[520px]" />;
const DEMOS = {
  clinic: dynamic(() => import("./IndustryDemos").then((file) => file.WaitingListDemo), { loading }),
  food: dynamic(() => import("./IndustryDemos").then((file) => file.DirectOrderDemo), { loading }),
  solar: dynamic(() => import("./IndustryDemos").then((file) => file.PriceRangeDemo), { loading }),
};
const INDUSTRIES = [
  { id: "clinic", Icon: Stethoscope },
  { id: "food", Icon: Pizza },
  { id: "solar", Icon: SunMedium },
] as const;

/** Three buttons under the projects. Each opens a working demo for one kind of business. */
export function IndustryPicker() {
  const { t, lang } = useLanguage();
  const copy = t.industries;
  const [active, setActive] = useState<keyof typeof DEMOS | null>(null);
  const Demo = active && DEMOS[active];
  const close = () => setActive(null);

  return (
    <div className="shell mt-6">
      <div className="glass rounded-2xl p-5">
        <h3 className="title text-xl">{copy.title}</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {INDUSTRIES.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              aria-haspopup="dialog"
              onClick={() => setActive(id)}
              className="group flex items-center gap-4 rounded-xl border border-line bg-bg p-4 text-left transition-colors hover:border-accent"
            >
              <Icon className="size-7 shrink-0 text-accent" aria-hidden="true" />
              <span className="grow">
                <span className="title block text-lg">{copy[id].name}</span>
                <span className="mt-0.5 block text-[0.9375rem] leading-snug text-muted">{copy[id].problem}</span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <Dialog
        wide
        open={Boolean(active)}
        onClose={close}
        title={active ? copy[active].name : ""}
        intro={active && copy[active].fix}
        closeLabel={t.work.close}
      >
        {Demo && (
          <>
            <div className="overflow-hidden rounded-xl border border-line">
              <Demo key={`${active}${lang === "pl"}`} />
            </div>
            <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <p className="text-[0.9375rem] text-muted">{copy.note}</p>
              <Button
                variant="secondary"
                className="shrink-0"
                onClick={() => {
                  close();
                  // Closing gives focus and scrolling back to the page first.
                  requestAnimationFrame(() => document.getElementById("quote")?.scrollIntoView());
                }}
              >
                {copy.cta}
                <ArrowRight className="size-[18px]" aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
