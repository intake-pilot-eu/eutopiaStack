"use client";

import { useLanguage } from "@/providers/LanguageProvider";

/** Key figures. They close the hero on tall screens, and follow it as a strip of their own on others. */
export function Metrics({ className = "" }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <div className={`border-y border-line bg-surface/70 backdrop-blur-md ${className}`}>
      <dl className="shell grid grid-cols-2 md:grid-cols-4">
        {t.hero.metrics.map((metric) => (
          <div
            key={metric.label}
            className="flex flex-col-reverse justify-end border-line py-5 odd:pr-4 even:border-l even:pl-5 max-md:nth-[n+3]:border-t md:border-l md:pl-7 md:first:border-l-0 md:first:pl-0"
          >
            <dt className="text-[0.9375rem] leading-snug text-muted">{metric.label}</dt>
            <dd className="title whitespace-nowrap text-[clamp(1.5rem,2.4vw,2rem)] tabular-nums">{metric.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The same figures after the opening, with the introduction that small screens have no room for. */
export function HeroDetails() {
  const { t } = useLanguage();
  return (
    <div className="bg-bg tall:hidden">
      <p className="shell py-10 text-lg text-muted md:hidden lite:hidden">{t.hero.sub}</p>
      <Metrics />
    </div>
  );
}
