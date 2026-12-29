"use client";

import { useLanguage } from "@/providers/LanguageProvider";

export function Metrics() {
  const { t } = useLanguage();
  return (
    <div className="border-y border-line bg-surface">
      {/* Phones have no room for this text beside the blocks, so it follows them. */}
      <p className="shell pt-10 text-lg md:hidden lite:hidden">{t.hero.sub}</p>
      <dl className="shell grid grid-cols-2 lg:grid-cols-4">
        {t.hero.metrics.map((metric, i) => (
          <div
            key={metric.label}
            className={`flex flex-col-reverse justify-end py-6 md:py-8 ${i % 2 ? "border-l border-line pl-5 md:pl-8" : "pr-4 lg:pl-8 lg:first:pl-0"} ${i > 1 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
          >
            <dt className="mt-1 text-[0.9375rem] leading-snug text-muted">{metric.label}</dt>
            <dd className="title text-[clamp(1.35rem,3vw,2.25rem)]">{metric.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
