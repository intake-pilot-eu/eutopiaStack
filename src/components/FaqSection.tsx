"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { SectionTitle } from "./kinetic";

export function FaqSection() {
  const { t } = useLanguage();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" className="relative px-2.5 py-16 md:px-6 md:py-24">
      <div className="frost shell max-w-[1320px]! rounded-3xl py-8 md:py-12">
        <div className="gap-12 lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
          <SectionTitle title={t.faq.title} />
          <div className="mt-4 lg:mt-0">
            {t.faq.items.map((item, i) => {
              const isOpen = open === i;
              return (
                <div key={i} className="border-b border-field/60">
                  <h3>
                    <button
                      type="button"
                      id={`faq-q-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-a-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="group flex w-full items-start justify-between gap-6 py-4 text-left"
                    >
                      <span className="title text-lg transition-transform duration-300 ease-out group-hover:translate-x-1.5">{item.q}</span>
                      <Plus
                        className={`size-6 shrink-0 text-accent transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <div
                    id={`faq-a-${i}`}
                    role="region"
                    aria-labelledby={`faq-q-${i}`}
                    inert={!isOpen}
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[66ch] pb-5 leading-normal">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
