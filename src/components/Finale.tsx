"use client";

import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { Magnetic, MaskedWords, RollLabel } from "./kinetic";

/** The last call to action. The blocks rebuild the logo beside it. */
export function Finale() {
  const { t } = useLanguage();
  return (
    <section id="finale" className="border-t border-line">
      <div className="shell grid items-center gap-8 pb-16 pt-14 md:min-h-[88svh] md:grid-cols-[1fr_1.1fr] md:py-16 lite:min-h-0 lite:py-24">
        <div className="max-md:order-2">
          <h2 className="display text-[clamp(2.6rem,6vw,5.25rem)]">
            <MaskedWords text={t.finale.title} />
          </h2>
          <p className="mt-5 max-w-[42ch] text-lg text-muted">{t.finale.body}</p>
          <Magnetic className="mt-8 inline-block">
            <LinkButton href="#quote">
              <RollLabel>{t.hero.ctaQuote}</RollLabel>
              <ArrowRight className="size-[18px]" aria-hidden="true" />
            </LinkButton>
          </Magnetic>
        </div>
        <div data-shape="logo" aria-hidden="true" className="h-[300px] md:h-[min(70svh,620px)] lite:hidden" />
      </div>
    </section>
  );
}
