"use client";

import { Check } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { useLanguage } from "@/providers/LanguageProvider";

const CLINIC = {
  pl: {
    name: "Twoja klinika",
    lead: "Umów wizytę u specjalisty",
    doctors: ["Kardiologia", "Dermatologia", "Ortopedia"],
    pick: "Wybierz godzinę",
    book: "Zarezerwuj wizytę",
    done: "Wizyta zarezerwowana",
  },
  en: {
    name: "Your clinic",
    lead: "Book a visit with a specialist",
    doctors: ["Cardiology", "Dermatology", "Orthopaedics"],
    pick: "Choose a time",
    book: "Book the visit",
    done: "Visit booked",
  },
};
const SLOTS = [
  ["08:30", "09:15", "11:00", "14:45"],
  ["10:00", "12:30", "13:15", "16:00"],
  ["09:00", "11:45", "15:30", "17:15"],
];

const CLINIC_COLOURS = { green: "#1f5a46", navy: "#24477f" };
export type ClinicColour = keyof typeof CLINIC_COLOURS;

/**
 * The website that grows in the sample build room. `stage` shows it half built:
 * 1 wireframe, 2 colours and specialists, 3 booking, 4 languages, 5 finished. It keeps its own colours in both themes.
 */
export function SampleSite({ stage = 5, colour = "green" }: { stage?: number; colour?: ClinicColour }) {
  const { lang } = useLanguage();
  const [chosen, setChosen] = useState<"pl" | "en" | null>(null);
  const site = chosen ?? (lang === "pl" ? "pl" : "en");
  const copy = CLINIC[site];
  const main = CLINIC_COLOURS[colour];
  const [doctor, setDoctor] = useState(0);
  const [slot, setSlot] = useState<string | null>("09:15");
  const [booked, setBooked] = useState(false);

  if (stage === 1) return <Wireframe />;

  return (
    <div
      lang={site}
      className={`@container min-h-[400px] transition-colors duration-500 ${colour === "navy" ? "bg-[#e8edf5] text-[#172844]" : "bg-[#e9f0ea] text-[#17352b]"}`}
      style={{ "--main": main } as CSSProperties}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 @2xl:px-8">
        <p className="font-bold">{copy.name}</p>
        {stage > 3 && (
          <div className="flex rounded-full bg-white p-0.5">
            {(["pl", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={site === code}
                onClick={() => setChosen(code)}
                className="min-h-9 min-w-10 rounded-full px-3 text-sm font-semibold outline-(--main) aria-pressed:bg-(--main) aria-pressed:text-white"
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid gap-6 px-5 pb-7 pt-3 @2xl:grid-cols-2 @2xl:gap-10 @2xl:px-8 @2xl:pt-8">
        <p className="max-w-[14ch] text-4xl font-semibold leading-[1.08] tracking-tight @2xl:text-5xl">{copy.lead}</p>
        <div className="rounded-2xl bg-white p-5">
          <div className="flex flex-wrap gap-2">
            {copy.doctors.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={doctor === i}
                onClick={() => {
                  setDoctor(i);
                  setSlot(null);
                  setBooked(false);
                }}
                className="min-h-10 rounded-full border border-[#a9beb2] px-4 text-sm font-medium outline-(--main) aria-pressed:border-(--main) aria-pressed:bg-(--main) aria-pressed:text-white"
              >
                {name}
              </button>
            ))}
          </div>
          {stage > 2 && (
            <>
              <p className="mb-2 mt-5 text-sm font-medium">{copy.pick}</p>
              <div className="grid grid-cols-4 gap-2">
                {SLOTS[doctor].map((time) => (
                  <button
                    key={time}
                    type="button"
                    aria-pressed={slot === time}
                    onClick={() => {
                      setSlot(time);
                      setBooked(false);
                    }}
                    className="min-h-11 rounded-lg bg-[#eef2f1] text-sm font-semibold tabular-nums outline-(--main) hover:bg-[#d6e4da] aria-pressed:bg-[#ffd9a8]"
                  >
                    {time}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!slot || booked}
                onClick={() => setBooked(true)}
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-(--main) px-4 font-semibold text-white outline-(--main) disabled:bg-[#d6e4da] disabled:text-[#17352b]"
              >
                {booked && <Check className="size-5" aria-hidden="true" />}
                {booked ? `${copy.done}, ${slot}` : copy.book}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Wireframe() {
  const box = "rounded border-2 border-dashed border-[#77818c]";
  return (
    <div className="@container min-h-[400px] bg-[#eef0f2]">
      <div className="flex items-center justify-between px-5 py-4 @2xl:px-8">
        <span className="h-5 w-28 bg-[#17352b]/20" />
        <span className={`h-9 w-20 ${box}`} />
      </div>
      <div className="grid gap-6 px-5 pb-7 pt-3 @2xl:grid-cols-2 @2xl:gap-10 @2xl:px-8 @2xl:pt-8">
        <div className="space-y-3">
          <span className="block h-9 w-4/5 bg-[#17352b]/20" />
          <span className="block h-9 w-3/5 bg-[#17352b]/20" />
          <span className="block h-9 w-2/3 bg-[#17352b]/20" />
        </div>
        <div className={`grid gap-4 p-5 ${box}`}>
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-10 grow ${box}`} />
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-11 ${box}`} />
            ))}
          </div>
          <span className="h-12 bg-[#17352b]/20" />
        </div>
      </div>
    </div>
  );
}
