"use client";

import { CalendarCheck, Check, Stethoscope, TrendingUp } from "lucide-react";
import { formatPrice } from "@/lib/pricing";
import type { ProjectId } from "@/lib/projects";
import { useLanguage } from "@/providers/LanguageProvider";
import { Jacket, KLINIKA, SHELLS } from "./WorkMockups";

type Depth = "far" | "near";

const PANEL = "rounded-xl p-3.5 shadow-[0_24px_40px_-12px_rgb(3_6_14/0.55)] md:p-4";

/** Parts of each interface that float in front of it. `near` floats higher than `far`. */
export function ProjectWidget({ id, depth }: { id: ProjectId; depth: Depth }) {
  const { t, lang } = useLanguage();
  const euro = (amount: number) => formatPrice(amount, "EUR", lang);

  if (id === "finops") {
    const copy = t.mock.finops;
    return depth === "near" ? (
      <div className={`${PANEL} bg-[#c5f04a] text-[#101312]`}>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <TrendingUp className="size-4" /> {copy.incoming}
        </p>
        <p className="text-2xl font-bold tabular-nums tracking-tight md:text-3xl">{euro(48000)}</p>
        <div className="mt-2 flex h-9 items-end gap-1.5">
          {[62, 74, 58, 88, 79, 96].map((value) => (
            <span key={value} className="w-3.5 rounded-t-sm bg-[#101312]" style={{ height: `${value}%` }} />
          ))}
        </div>
      </div>
    ) : (
      <div className={`${PANEL} flex items-center gap-3 border border-[#39423b] bg-[#1c221e] text-[#f2f5ee]`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#c5f04a] text-[#101312]">
          <Check className="size-4" strokeWidth={3} />
        </span>
        <span className="text-sm leading-snug">
          <span className="block font-semibold">{copy.approved}</span>
          <span className="text-[#b4bdb0]">{copy.requests[1]}</span>
        </span>
      </div>
    );
  }

  if (id === "klinika") {
    const copy = KLINIKA[lang === "pl" ? "pl" : "en"];
    return depth === "near" ? (
      <div lang={lang === "pl" ? "pl" : "en"} className={`${PANEL} flex items-center gap-3.5 bg-white text-[#17352b]`}>
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#1f5a46] text-white">
          <CalendarCheck className="size-6" />
        </span>
        <span className="leading-snug">
          <span className="block font-semibold">{copy.done}</span>
          <span className="text-sm tabular-nums">{copy.doctors[0]}, 09:15</span>
        </span>
      </div>
    ) : (
      <div
        lang={lang === "pl" ? "pl" : "en"}
        className={`${PANEL} flex items-center gap-2.5 bg-[#ffd9a8] text-sm font-bold text-[#17352b]`}
      >
        <Stethoscope className="size-5" />
        {copy.doctors[0]}
      </div>
    );
  }

  const copy = t.mock.veloce;
  return depth === "near" ? (
    <div className={`${PANEL} w-[200px] bg-[#1b1b19] text-[#f3f1ea] md:w-[230px]`}>
      <p className="flex justify-between gap-3 text-sm font-semibold">
        <span>{copy.product}</span>
        <span className="tabular-nums">{euro(149)}</span>
      </p>
      <p className="mt-3 rounded-md bg-[#ff5a1f] px-3 py-2 text-center text-sm font-bold text-[#1b1b19]">{copy.pay}</p>
    </div>
  ) : (
    <div className="w-[120px] drop-shadow-[0_22px_18px_rgb(3_6_14/0.4)] md:w-[150px]">
      <Jacket {...SHELLS[0]} />
    </div>
  );
}
