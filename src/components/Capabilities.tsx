"use client";

import { useLanguage } from "@/providers/LanguageProvider";
import { SectionHeader } from "./kinetic";

export function Capabilities() {
  const { t } = useLanguage();
  return (
    <section id="capabilities">
      <SectionHeader title={t.capabilities.title} intro={t.capabilities.intro} shape="gear" />
      <div className="bg-bg pb-24 md:pb-28">
        <div className="shell">
          {" "}
          <ol>
            {t.capabilities.items.map((item, i) => (
              <li key={item.title} className="group relative overflow-hidden border-t border-line last:border-b">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-bottom scale-y-0 bg-accent transition-transform duration-500 ease-out group-hover:scale-y-100"
                />
                <div className="relative grid gap-4 py-9 transition-[padding,color] duration-500 ease-out group-hover:text-on-accent md:grid-cols-[4rem_1.15fr_1fr] md:gap-8 md:py-12 md:group-hover:px-7">
                  <span className="title text-xl tabular-nums text-accent transition-colors duration-500 group-hover:text-on-accent">
                    {`0${i + 1}`}
                  </span>
                  <h3 className="title text-[clamp(1.75rem,3.4vw,2.75rem)]">{item.title}</h3>
                  <div>
                    <p className="text-lg">{item.body}</p>
                    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-medium text-muted transition-colors duration-500 group-hover:text-on-accent">
                      {item.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
