"use client";

import { useTour } from "@/lib/tour";
import { useLanguage } from "@/providers/LanguageProvider";
import { SectionTitle } from "./kinetic";
import { Scene } from "./Scene";

/** What we do, beside the map that comes apart into its three layers. */
export function Capabilities() {
  const { t } = useLanguage();
  const { stage, step, run } = useTour();
  return (
    <Scene scene="map" id="capabilities" className="justify-end pb-[5svh] wide:justify-center wide:pb-0">
      <div className="shell">
        <div className="wide:ml-auto wide:max-w-[48%] lite:max-w-none">
          <SectionTitle key={run} title={t.capabilities.title} />
          <ol className="mt-[2.4svh] grid gap-[1.9svh] wide:mt-[4svh] wide:gap-[3.4svh]">
            {t.capabilities.items.map((item, i) => (
              <li
                key={item.title}
                className={`border-l-2 pl-4 transition-[border-color,opacity,translate] duration-500 wide:pl-6 ${
                  stage === 1 && step >= 0 && step !== i ? "border-line opacity-45" : "border-accent"
                } ${stage === 1 && step === i ? "lit translate-x-2" : ""}`}
              >
                <h3 className="title text-lg wide:text-[clamp(1.25rem,3svh,1.65rem)]">{item.title}</h3>
                <p className="tour-rest mt-1 max-w-[46ch] text-[0.9375rem] leading-snug text-muted snug:hidden low:hidden wide:mt-2 wide:lg:text-lg wide:lg:leading-snug">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Scene>
  );
}
