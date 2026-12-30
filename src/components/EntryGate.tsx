"use client";

import { ArrowRight, AudioLines } from "lucide-react";
import { useEffect, useRef } from "react";
import { getTour, leaveGate, setTour, useTour } from "@/lib/tour";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { LanguageSwitcher } from "./Controls";
import { Logo } from "./Logo";

/**
 * First visit: a glass panel over the resting 3D scene. Starting the tour here also gives the browser the
 * click it needs before it allows sound. The boot script in layout.tsx sets `data-gate`, so the panel is
 * there from the first paint and never flashes for visitors who have seen it.
 */
export function EntryGate({ onStart }: { onStart: () => void }) {
  const { t } = useLanguage();
  const { status } = useTour();
  const panel = useRef<HTMLDivElement>(null);
  const copy = t.tour;

  useEffect(() => {
    if (document.documentElement.dataset.gate === undefined) return;
    setTour({ status: "gate" });
    // React mounts effects twice in development, so leave the state as it was found.
    return () => {
      if (getTour().status === "gate") setTour({ status: "free" });
    };
  }, []);

  useEffect(() => {
    if (status === "gate") panel.current?.focus({ preventScroll: true });
  }, [status]);

  const skip = () => {
    leaveGate();
    setTour({ status: "free" });
    document.getElementById("content")?.focus({ preventScroll: true });
  };

  return (
    <div className="entry-gate fixed inset-0 z-50 overflow-y-auto">
      <div className="grid min-h-full place-items-center p-5">
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gate-title"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === "Escape") skip();
          }}
          className="gate-panel glass flex w-full max-w-[520px] flex-col items-center rounded-3xl px-5 py-8 text-center outline-none sm:px-10 sm:py-10"
        >
          <Logo />
          <h2 id="gate-title" className="display mt-7 text-[clamp(1.9rem,5vw,2.75rem)]">
            {copy.title}
          </h2>
          <p className="mt-3 max-w-[40ch] leading-snug text-muted">{copy.body}</p>
          <LanguageSwitcher className="mt-6 bg-bg/60" />
          <Button className="gate-start mt-6 w-full" onClick={onStart}>
            <AudioLines className="size-5 shrink-0" aria-hidden="true" />
            {copy.start}
          </Button>
          <button
            type="button"
            onClick={skip}
            className="group mt-4 inline-flex min-h-11 items-center gap-2 rounded-md text-[0.9375rem] font-medium text-muted underline underline-offset-4 hover:text-ink"
          >
            {copy.skipGate}
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
