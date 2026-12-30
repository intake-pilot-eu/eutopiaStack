"use client";

import { useEffect, useRef } from "react";
import { flight, readScroll, viewAt } from "@/lib/scene/flight";
import { useLanguage } from "@/providers/LanguageProvider";

/** One mark for every section of the flight. */
const TICKS = [0, 25, 55, 80, 100];

/** The edge of the screen shows how far the flight is, and how high the camera stands over Warsaw. */
export function ScrollHud() {
  const { t } = useLanguage();
  const bar = useRef<HTMLSpanElement>(null);
  const metres = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let frame = 0;
    let shown = "";
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const lite = document.documentElement.dataset.lite !== undefined;
      const progress = lite ? readScroll() : flight.progress;
      if (bar.current) bar.current.style.transform = `scaleY(${progress.toFixed(4)})`;
      // Beside the quote builder there is only room for the text on large screens.
      if (text.current) text.current.style.opacity = progress > 0.74 && innerWidth < 1400 ? "0" : "1";
      const height = `${Math.round(viewAt(progress, innerWidth / innerHeight > 1.05).height * 10)}M`;
      if (height !== shown && metres.current) metres.current.textContent = shown = height;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="scroll-hud pointer-events-none fixed bottom-6 right-1.5 top-24 z-30 flex items-stretch gap-1.5 md:right-3"
    >
      <p
        ref={text}
        className="transition-opacity duration-300 hidden self-center whitespace-nowrap text-[0.6875rem] font-semibold uppercase tracking-[0.06em] tabular-nums [writing-mode:vertical-rl] md:block low:hidden"
      >
        {`${t.hud.city} // 52.2318° N, 21.0060° E — ${t.hud.elevation}: `}
        <span ref={metres} className="inline-block min-h-[4ch]">
          13M
        </span>
      </p>
      <span className="relative w-0.5 rounded-full bg-field/50">
        <span ref={bar} className="absolute inset-0 origin-top scale-y-0 rounded-full bg-accent" />
        {TICKS.map((tick) => (
          <span key={tick} className="absolute right-0 h-0.5 w-1.5 bg-field" style={{ top: `${tick}%` }} />
        ))}
      </span>
    </div>
  );
}
