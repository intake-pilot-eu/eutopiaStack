"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { CONTACT_EMAIL } from "@/lib/site-config";
import { useLanguage } from "@/providers/LanguageProvider";
import { MaskedWords } from "./kinetic";

export function FaqSection() {
  const { t } = useLanguage();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="shell grid gap-12 py-24 md:py-36 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
      <div>
        <h2 className="display text-[clamp(2.25rem,4.4vw,3.75rem)]">
          <MaskedWords text={t.faq.title} />
        </h2>
        <p className="mt-6 text-muted">
          {t.faq.more}
          <br />
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-accent underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
        </p>
      </div>

      <div className="border-t border-line">
        {t.faq.items.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={i} className="border-b border-line">
              <h3>
                <button
                  type="button"
                  id={`faq-q-${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="group flex w-full items-start justify-between gap-6 py-6 text-left"
                >
                  <span className="title text-xl transition-transform duration-300 ease-out group-hover:translate-x-1.5 md:text-2xl">{item.q}</span>
                  <Plus
                    className={`mt-1 size-6 shrink-0 text-accent transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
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
                  <p className="max-w-[66ch] pb-7 text-muted">{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
