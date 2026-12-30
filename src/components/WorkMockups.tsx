"use client";

import { Check } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { formatPrice } from "@/lib/pricing";
import { useLanguage } from "@/providers/LanguageProvider";

/*
 * Working interface previews, shown cropped on the cards and in full inside the modal.
 * Each has its own brand colours, so they use fixed values instead of the site theme.
 */

const MONTHS_IN = [62, 74, 58, 88, 79, 96];
const MONTHS_OUT = [48, 52, 61, 57, 66, 59];
const INVOICES = [
  { client: "Nordhaven Logistics", amount: 8420, paid: true },
  { client: "Atelier Brume", amount: 3150, paid: false },
  { client: "Kowal & Synowie", amount: 12900, paid: true },
  { client: "Lindqvist Energy", amount: 5760, paid: false },
];
const REQUEST_AMOUNTS = [4800, 1290, 960];

export function FinOpsMockup() {
  const { t, lang } = useLanguage();
  const copy = t.mock.finops;
  const [tab, setTab] = useState(0);
  const [month, setMonth] = useState(5);
  const [approved, setApproved] = useState<number[]>([]);
  const euro = (n: number) => formatPrice(n, "EUR", lang);

  return (
    <div className="@container bg-[#101312] text-[#f2f5ee]">
      <div className="grid min-h-[400px] @2xl:grid-cols-[180px_1fr]">
        <div className="flex gap-1 overflow-x-auto border-b border-[#2b312d] p-3 @2xl:flex-col @2xl:overflow-visible @2xl:border-b-0 @2xl:border-r @2xl:p-4">
          <p className="mr-3 shrink-0 self-center whitespace-nowrap font-bold @2xl:mb-5 @2xl:self-start @2xl:px-3">
            FinOps <span className="text-[#c5f04a]">Flow</span>
          </p>
          {copy.tabs.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={tab === i}
              onClick={() => setTab(i)}
              className="min-h-10 shrink-0 rounded-md px-3 text-left text-sm font-medium text-[#b4bdb0] outline-[#c5f04a] hover:text-white aria-pressed:bg-[#c5f04a] aria-pressed:text-[#101312]"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-4 @2xl:p-7">
          {tab === 0 && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
                <div>
                  <p className="text-sm text-[#b4bdb0]">{copy.balance}</p>
                  <p className="text-4xl font-semibold tracking-tight tabular-nums">{euro(184260 + (month - 5) * 6140)}</p>
                </div>
                <div className="flex gap-5 text-sm tabular-nums">
                  <p className="flex items-center gap-2">
                    <span className="size-2.5 rounded-sm bg-[#c5f04a]" /> {copy.incoming} {euro(MONTHS_IN[month] * 500)}
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="size-2.5 rounded-sm bg-[#6f7d6b]" /> {copy.outgoing} {euro(MONTHS_OUT[month] * 500)}
                  </p>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-6 gap-2 @2xl:gap-4">
                {copy.months.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={month === i}
                    aria-label={`${label}: ${copy.incoming} ${euro(MONTHS_IN[i] * 500)}, ${copy.outgoing} ${euro(MONTHS_OUT[i] * 500)}`}
                    onClick={() => setMonth(i)}
                    className="rounded-md p-1 text-xs text-[#b4bdb0] outline-[#c5f04a] hover:bg-[#1a1f1c] aria-pressed:bg-[#1f2521] aria-pressed:text-white"
                  >
                    <span className="flex h-44 items-end justify-center gap-1">
                      <span className="w-2/5 max-w-7 rounded-t-sm bg-[#c5f04a]" style={{ height: `${MONTHS_IN[i]}%` }} />
                      <span className="w-2/5 max-w-7 rounded-t-sm bg-[#6f7d6b]" style={{ height: `${MONTHS_OUT[i]}%` }} />
                    </span>
                    <span className="mt-2 block">{label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 1 && (
            <ul>
              {INVOICES.map((invoice) => (
                <li
                  key={invoice.client}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#2b312d] py-4"
                >
                  <span className="font-medium">{invoice.client}</span>
                  <span className="flex items-center gap-4 text-sm">
                    <span className="tabular-nums">{euro(invoice.amount)}</span>
                    <span
                      className={`rounded px-2 py-1 font-medium ${invoice.paid ? "bg-[#c5f04a] text-[#101312]" : "bg-[#3a2f17] text-[#ffd479]"}`}
                    >
                      {invoice.paid ? copy.paid : copy.due}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {tab === 2 && (
            <ul>
              {copy.requests.map((label, i) => (
                <li key={label} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2b312d] py-4">
                  <span>
                    <span className="block font-medium">{label}</span>
                    <span className="text-sm tabular-nums text-[#b4bdb0]">{euro(REQUEST_AMOUNTS[i])}</span>
                  </span>
                  <button
                    type="button"
                    disabled={approved.includes(i)}
                    onClick={() => setApproved((list) => [...list, i])}
                    className="min-h-10 rounded-md border border-[#c5f04a] px-4 text-sm font-semibold text-[#c5f04a] outline-[#c5f04a] enabled:hover:bg-[#c5f04a] enabled:hover:text-[#101312] disabled:border-transparent"
                  >
                    {approved.includes(i) ? copy.approved : copy.approve}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export const KLINIKA = {
  pl: {
    lead: "Umów wizytę u specjalisty na Wilanowie",
    doctors: ["Kardiologia", "Dermatologia", "Ortopedia"],
    pick: "Wybierz godzinę",
    book: "Zarezerwuj wizytę",
    done: "Wizyta zarezerwowana",
  },
  en: {
    lead: "Book a specialist in Wilanów",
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
 * `stage` lets the Live Build Room show the site half built:
 * 1 wireframe, 2 colours and specialists, 3 booking, 4 languages. The default is the finished site.
 */
export function KlinikaMockup({ stage = 5, colour = "green" }: { stage?: number; colour?: ClinicColour }) {
  const { lang } = useLanguage();
  const [chosen, setChosen] = useState<"pl" | "en" | null>(null);
  const site = chosen ?? (lang === "pl" ? "pl" : "en");
  const copy = KLINIKA[site];
  const main = CLINIC_COLOURS[colour];
  const [doctor, setDoctor] = useState(0);
  const [slot, setSlot] = useState<string | null>("09:15");
  const [booked, setBooked] = useState(false);

  if (stage === 1) return <KlinikaWireframe />;

  return (
    <div
      lang={site}
      className={`@container min-h-[400px] transition-colors duration-500 ${colour === "navy" ? "bg-[#e8edf5] text-[#172844]" : "bg-[#e9f0ea] text-[#17352b]"}`}
      style={{ "--main": main } as CSSProperties}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 @2xl:px-8">
        <p className="font-bold">Klinika Wilanów</p>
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

function KlinikaWireframe() {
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

export const SHELLS = [
  { body: "#ff5a1f", shade: "#d9430d", trim: "#1b1b19" },
  { body: "#2a2b2e", shade: "#17181a", trim: "#ff5a1f" },
  { body: "#8cc6e0", shade: "#62a6c4", trim: "#1b1b19" },
];

export function Jacket({ body, shade, trim }: (typeof SHELLS)[number]) {
  return (
    <svg viewBox="0 0 240 240" className="mx-auto block h-auto w-full max-w-[250px]" aria-hidden="true">
      <path d="M84 40 40 62 14 176 48 188 66 116Z" fill={shade} />
      <path d="M156 40 200 62 226 176 192 188 174 116Z" fill={shade} />
      <path d="M84 38 102 28H138L156 38 176 62 172 206C140 216 100 216 68 206L64 62Z" fill={body} />
      <path d="M102 28C104 44 136 44 138 28L144 20H96Z" fill={shade} />
      <path d="M120 40V212" stroke={trim} strokeWidth="3.5" />
      <path d="M65 104 175 74M66 120 174 90" stroke={trim} strokeWidth="5" />
      <path d="M17 164 51 176M223 164 189 176" stroke={trim} strokeWidth="5" />
      <path d="M134 128H160V142H134Z" fill={shade} />
    </svg>
  );
}

export function VeloceMockup() {
  const { t, lang } = useLanguage();
  const copy = t.mock.veloce;
  const [shell, setShell] = useState(0);
  const [size, setSize] = useState("M");
  const [cart, setCart] = useState(0);
  const [paid, setPaid] = useState(false);

  return (
    <div className="@container min-h-[400px] bg-[#f3f1ea] text-[#1b1b19]">
      <div className="flex items-center justify-between gap-4 border-b-2 border-[#1b1b19] px-5 py-3.5 @2xl:px-8">
        <p className="text-lg font-black italic tracking-tight">VELOCE</p>
        <p className="text-sm font-semibold tabular-nums">
          {copy.cart} ({cart})
        </p>
      </div>
      <div className="grid gap-6 p-5 @2xl:grid-cols-2 @2xl:items-center @2xl:gap-10 @2xl:p-8">
        <Jacket {...SHELLS[shell]} />
        <div>
          <p className="text-3xl font-bold leading-tight tracking-tight">{copy.product}</p>
          <p className="mt-1">{copy.note}</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">{formatPrice(149, "EUR", lang)}</p>

          <p className="mt-5 text-sm font-semibold">
            {copy.colour}: {copy.colours[shell]}
          </p>
          <div className="mt-2 flex gap-2">
            {SHELLS.map((option, i) => (
              <button
                key={option.body}
                type="button"
                aria-label={copy.colours[i]}
                aria-pressed={shell === i}
                onClick={() => setShell(i)}
                className="size-11 rounded-full border-4 border-[#f3f1ea] outline-[#1b1b19] ring-[#1b1b19] aria-pressed:ring-2"
                style={{ background: option.body }}
              />
            ))}
          </div>

          <p className="mt-4 text-sm font-semibold">{copy.size}</p>
          <div className="mt-2 flex gap-2">
            {["S", "M", "L", "XL"].map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={size === option}
                onClick={() => setSize(option)}
                className="size-11 border-2 border-[#1b1b19] font-semibold outline-[#ff5a1f] aria-pressed:bg-[#1b1b19] aria-pressed:text-[#f3f1ea]"
              >
                {option}
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCart((n) => n + 1);
                setPaid(false);
              }}
              className="min-h-12 grow bg-[#ff5a1f] px-5 font-bold outline-[#1b1b19] hover:bg-[#1b1b19] hover:text-white"
            >
              {copy.add}
            </button>
            {(cart > 0 || paid) && (
              <button
                type="button"
                disabled={paid}
                onClick={() => {
                  setPaid(true);
                  setCart(0);
                }}
                className="min-h-12 grow border-2 border-[#1b1b19] px-5 font-bold outline-[#ff5a1f] disabled:bg-[#cfe8c9]"
              >
                {paid ? copy.paid : copy.pay}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
