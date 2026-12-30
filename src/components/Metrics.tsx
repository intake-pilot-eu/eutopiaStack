"use client";

import { useLanguage } from "@/providers/LanguageProvider";

/** Key figures at the end of the first screen. */
export function Metrics({ className = "" }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <div className={`border-y border-line bg-surface/70 backdrop-blur-md ${className}`}>
      <dl className="shell grid grid-cols-2 md:grid-cols-4">
        {t.hero.metrics.map((metric) => (
          <div
            key={metric.label}
            className="flex flex-col-reverse justify-end border-line py-3 md:py-5 odd:pr-4 even:border-l even:pl-5 max-md:nth-[n+3]:border-t md:border-l md:pl-7 md:first:border-l-0 md:first:pl-0"
          >
            <dt className="text-[0.9375rem] leading-snug text-muted">{metric.label}</dt>
            <dd className="title whitespace-nowrap text-[clamp(1.3rem,2.4vw,2rem)] tabular-nums">{metric.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
