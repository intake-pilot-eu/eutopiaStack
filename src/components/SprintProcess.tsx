"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTour } from "@/lib/tour";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { SectionTitle } from "./kinetic";

const LiveRoom = dynamic(() => import("./LiveRoom").then((file) => file.LiveRoom), {
  ssr: false,
  loading: () => <div className="h-[70svh]" />,
});

/** The four stages, beside the city seen from above. The sample build room opens in a window. */
export function SprintProcess() {
  const { t } = useLanguage();
  const { stage, step: spotlight, run } = useTour();
  const [open, setOpen] = useState(false);

  return (
    <section id="process" data-view="process" className="flex min-h-svh items-center py-16 lite:min-h-0">
      <div className="shell">
        <div className="md:max-w-[56%] lite:max-w-none">
          <SectionTitle key={run} title={t.process.title} intro={t.process.intro} />
          <ol className="mt-7 grid gap-3 sm:grid-cols-2">
            {t.process.steps.map((step, i) => (
              <li
                key={step.title}
                className={`glass flex flex-col rounded-2xl p-5 transition-[border-color,box-shadow] duration-500 ${stage === 2 && spotlight === i ? "lit" : ""}`}
              >
                <p className={`title text-2xl ${i === 3 ? "text-ok" : "text-accent"}`}>{step.when}</p>
                <h3 className="mt-1 font-semibold leading-snug">{step.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-snug text-muted">
                  {t.process.get}: {step.get}
                </p>
              </li>
            ))}
          </ol>
          <div className="glass mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl p-5">
            <div className="max-w-[34ch]">
              <h3 className="title text-xl">{t.room.title}</h3>
              <p className="mt-1 leading-snug text-muted">{t.room.teaser}</p>
            </div>
            <Button variant="secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}>
              {t.room.open}
              <ArrowRight className="size-[18px]" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <Dialog wide open={open} onClose={() => setOpen(false)} title={t.room.title} intro={t.room.intro} closeLabel={t.checkout.close}>
        <LiveRoom />
      </Dialog>
    </section>
  );
}
