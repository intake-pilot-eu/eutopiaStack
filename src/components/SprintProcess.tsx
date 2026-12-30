"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useLanguage } from "@/providers/LanguageProvider";
import { Dialog } from "./Dialog";
import { SectionTitle } from "./kinetic";
import { Scene, TextButton } from "./Scene";

const LiveRoom = dynamic(() => import("./LiveRoom").then((file) => file.LiveRoom), {
  ssr: false,
  loading: () => <div className="h-[70svh]" />,
});

/** The four stages of a sprint, on the way down a long hall. The sample build room opens in a window. */
export function SprintProcess() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Scene scene="process" id="process" tone="dark" className="justify-end pb-[5svh] wide:justify-center wide:pb-0">
        <div className="shell">
          <div className="wide:max-w-[46%] lite:max-w-none">
            <SectionTitle title={t.process.title} />
            <ol className="mt-[2.4svh] grid gap-[1.4svh] wide:mt-[4svh] wide:gap-[2.4svh]">
              {t.process.steps.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[5.6rem_1fr] gap-x-4 wide:grid-cols-[7.5rem_1fr] wide:gap-x-6">
                  <p className={`title text-base wide:text-xl ${i === 3 ? "text-ok" : ""}`}>{step.when}</p>
                  <div>
                    <h3 className="font-semibold leading-snug low:text-base! wide:text-lg wide:leading-snug">{step.title}</h3>
                    <p className="text-[0.9375rem] leading-snug text-muted max-md:hidden low:hidden">{step.get}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-[2.4svh] max-w-[44ch] leading-snug snug:hidden low:hidden wide:mt-[4svh] wide:text-lg wide:leading-snug">
              {t.room.teaser}
            </p>
            <TextButton data-room="" aria-haspopup="dialog" className="mt-2" onClick={() => setOpen(true)}>
              {t.room.open}
            </TextButton>
          </div>
        </div>
      </Scene>

      <Dialog wide open={open} onClose={() => setOpen(false)} title={t.room.title} intro={t.room.intro} closeLabel={t.work.close}>
        <LiveRoom />
      </Dialog>
    </>
  );
}
