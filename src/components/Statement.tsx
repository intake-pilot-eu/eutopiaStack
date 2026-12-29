"use client";

import { useLanguage } from "@/providers/LanguageProvider";
import { FadeWords } from "./kinetic";

export function Statement() {
  const { t } = useLanguage();
  return (
    <section className="shell py-24 md:py-36">
      <p className="title max-w-[30ch] text-[clamp(1.75rem,4vw,3.25rem)] md:ml-[12%]">
        <FadeWords text={t.statement} />
      </p>
    </section>
  );
}
