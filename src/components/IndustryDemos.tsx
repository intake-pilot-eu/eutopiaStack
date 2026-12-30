"use client";

import { Check, Minus, Plus, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatPrice, type Currency } from "@/lib/pricing";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";

/* Visitors can change every figure. Starting values and their sources: docs/market-figures.md. Nothing is sent or stored. */

function useMoney() {
  const { lang } = useLanguage();
  const currency: Currency = lang === "pl" ? "PLN" : "EUR";
  return { currency, money: (amount: number) => formatPrice(amount, currency, lang) };
}

function Panes({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid border-t border-line lg:grid-cols-2">
      <div className="min-w-0 p-5 md:p-7">{left}</div>
      <div className="flex min-w-0 flex-col border-t border-line bg-raised p-5 md:p-7 lg:border-l lg:border-t-0">{right}</div>
    </div>
  );
}

type SliderProps = {
  label: string;
  text: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
};

function Slider({ label, text, onChange, ...input }: SliderProps) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4 leading-snug">
        {label}
        <span className="shrink-0 font-semibold tabular-nums">{text}</span>
      </span>
      <input
        type="range"
        {...input}
        aria-valuetext={text}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 h-8 w-full cursor-pointer accent-accent"
      />
    </label>
  );
}

const VISITS = [
  { time: "09:00", name: "Anna K." },
  { time: "10:30", name: "Piotr M." },
  { time: "12:30", name: "Ewa S." },
  { time: "14:30", name: "Jan L." },
  { time: "16:00", name: "Zofia R." },
];
const WAITING = [
  { name: "Ola N.", when: "morning" },
  { name: "Marek W.", when: "any" },
  { name: "Kasia B.", when: "afternoon" },
  { name: "Tomek Z.", when: "any" },
] as const;

function fits(when: (typeof WAITING)[number]["when"], time: string) {
  return when === "any" || (when === "morning" ? time < "12:00" : time > "14:00");
}

export function WaitingListDemo() {
  const { t } = useLanguage();
  const copy = t.industries.clinic;
  const [names, setNames] = useState<(string | null)[]>(VISITS.map((visit) => visit.name));
  const [slot, setSlot] = useState<number | null>(null);
  const [declined, setDeclined] = useState<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  const time = slot === null ? "" : VISITS[slot].time;
  const booked = slot === null ? null : names[slot];
  const offer =
    slot !== null && !booked
      ? WAITING.find((person) => fits(person.when, time) && !names.includes(person.name) && !declined.includes(person.name))
      : undefined;
  const refilled = names.filter((name) => WAITING.some((person) => person.name === name)).length;

  // The pressed button disappears, so focus moves to the message that replaces it.
  useEffect(() => {
    if (touched.current) panel.current?.focus();
  }, [names, declined]);

  const cancel = (index: number) => {
    touched.current = true;
    setNames(names.map((name, i) => (i === index ? null : name)));
    setDeclined([]);
    setSlot(index);
  };

  return (
    <Panes
      left={
        <>
          <h3 className="title text-xl">{copy.day}</h3>
          <ul className="mt-3">
            {VISITS.map((visit, i) => {
              const name = names[i];
              const fromList = name !== null && name !== visit.name;
              return (
                <li key={visit.time} className="flex min-h-16 items-center gap-4 border-b border-line py-2">
                  <span className="w-12 shrink-0 font-semibold tabular-nums">{visit.time}</span>
                  <span className="min-w-0 grow leading-snug">
                    {name ?? (
                      <span className="text-muted">{offer && slot === i ? fill(copy.offering, { name: offer.name }) : copy.free}</span>
                    )}
                    {fromList && (
                      <span className="flex items-center gap-1.5 text-[0.9375rem] text-ok">
                        <Check className="size-4 shrink-0" aria-hidden="true" />
                        {copy.filled}
                      </span>
                    )}
                  </span>
                  {name === visit.name && (
                    <button
                      type="button"
                      disabled={Boolean(offer)}
                      aria-label={fill(copy.cancelOf, { time: visit.time })}
                      onClick={() => cancel(i)}
                      className="min-h-11 rounded-lg border border-field px-3.5 text-[0.9375rem] font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-bg disabled:invisible"
                    >
                      {copy.cancel}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      }
      right={
        <>
          <div ref={panel} tabIndex={-1} className="rounded-xl border border-line bg-bg p-5 outline-none lg:min-h-[196px]">
            {offer ? (
              <>
                <p className="text-[0.9375rem] text-muted">{fill(copy.to, { name: offer.name })}</p>
                <p className="mt-1.5 text-lg leading-snug">{fill(copy.message, { time })}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Button
                    onClick={() => {
                      setNames(names.map((name, i) => (i === slot ? offer.name : name)));
                    }}
                  >
                    {copy.accept}
                  </Button>
                  <Button variant="secondary" onClick={() => setDeclined([...declined, offer.name])}>
                    {copy.decline}
                  </Button>
                </div>
              </>
            ) : (
              <p className={`text-lg leading-snug ${booked ? "text-ok" : ""}`}>
                {slot === null ? copy.idle : booked ? fill(copy.done, { name: booked, time }) : fill(copy.none, { time })}
              </p>
            )}
          </div>
          <h3 className="title mt-7 text-xl">{copy.waiting}</h3>
          <ol className="mt-2">
            {WAITING.map((person) => {
              const placed = names.includes(person.name);
              return (
                <li key={person.name} className="flex items-center justify-between gap-4 border-b border-line py-2.5">
                  <span className={placed ? "text-ok" : offer === person ? "font-semibold" : ""}>{person.name}</span>
                  <span className="text-[0.9375rem] text-muted">
                    {placed ? VISITS[names.indexOf(person.name)].time : copy[person.when]}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-auto flex min-h-11 flex-wrap items-center justify-between gap-3 pt-5">
            <p>
              {copy.count}: <span className="font-semibold tabular-nums">{refilled}</span>
            </p>
            {slot !== null && (
              <button
                type="button"
                onClick={() => {
                  setNames(VISITS.map((visit) => visit.name));
                  setDeclined([]);
                  setSlot(null);
                }}
                className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-field underline-offset-4 hover:decoration-ink"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                {copy.reset}
              </button>
            )}
          </div>
        </>
      }
    />
  );
}

const DISH_PRICES = { EUR: [8, 4, 7], PLN: [35, 16, 32] };

export function DirectOrderDemo() {
  const { t, lang } = useLanguage();
  const { currency, money } = useMoney();
  const copy = t.industries.food;
  const [amounts, setAmounts] = useState([2, 1, 0]);
  const [ordered, setOrdered] = useState(false);
  const [orders, setOrders] = useState(300);
  const [rate, setRate] = useState(30);
  const [share, setShare] = useState(25);

  const prices = DISH_PRICES[currency];
  const total = amounts.reduce((sum, amount, i) => sum + amount * prices[i], 0);
  const commission = (orders * total * rate) / 100;
  const percent = (value: number) => new Intl.NumberFormat(lang, { style: "percent" }).format(value / 100);
  const change = (index: number, by: number) => {
    setAmounts(amounts.map((amount, i) => (i === index ? Math.min(9, Math.max(0, amount + by)) : amount)));
    setOrdered(false);
  };
  const step =
    "grid size-11 shrink-0 place-items-center rounded-lg border border-field transition-colors hover:border-ink aria-disabled:opacity-40";

  return (
    <Panes
      left={
        <div className="flex h-full flex-col">
          <h3 className="title text-xl">{copy.guest}</h3>
          <ul className="mt-3">
            {copy.dishes.map((dish, i) => (
              <li key={dish} className="flex items-center gap-1.5 sm:gap-3 border-b border-line py-3.5">
                <span className="min-w-0 grow leading-snug">
                  <span className="block font-semibold">{dish}</span>
                  <span className="text-muted">{money(prices[i])}</span>
                </span>
                <button
                  type="button"
                  aria-label={fill(copy.remove, { dish })}
                  aria-disabled={amounts[i] === 0}
                  onClick={() => change(i, -1)}
                  className={step}
                >
                  <Minus className="size-4" aria-hidden="true" />
                </button>
                <span aria-live="polite" className="w-5 text-center font-semibold tabular-nums">
                  {amounts[i]}
                </span>
                <button
                  type="button"
                  aria-label={fill(copy.add, { dish })}
                  aria-disabled={amounts[i] === 9}
                  onClick={() => change(i, 1)}
                  className={step}
                >
                  <Plus className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex justify-between text-lg font-semibold">
            {copy.total} <span className="tabular-nums">{money(total)}</span>
          </p>
          <Button className="mt-4 w-full" aria-disabled={ordered} disabled={total === 0} onClick={() => setOrdered(true)}>
            {ordered && <Check className="size-[18px]" aria-hidden="true" />}
            {ordered ? copy.ordered : copy.order}
          </Button>
        </div>
      }
      right={
        <>
          <h3 className="title text-xl">{copy.numbers}</h3>
          <div className="mt-4 space-y-4">
            <Slider label={copy.orders} text={String(orders)} min={50} max={2000} step={50} value={orders} onChange={setOrders} />
            <Slider label={copy.rate} text={percent(rate)} min={5} max={40} step={1} value={rate} onChange={setRate} />
            <Slider label={copy.share} text={percent(share)} min={0} max={100} step={5} value={share} onChange={setShare} />
          </div>
          <dl className="mt-6 border-t border-line pt-5" aria-live="polite">
            <dt>{copy.keep}</dt>
            <dd className="title text-[clamp(2rem,4vw,2.75rem)] tabular-nums text-ok">{money(Math.round((commission * share) / 100))}</dd>
            <dt className="mt-3 inline text-muted">{copy.now}: </dt>
            <dd className="inline font-semibold tabular-nums">{money(Math.round(commission))}</dd>
          </dl>
          <p className="mt-4 text-[0.9375rem] leading-snug text-muted">{copy.basis}</p>
        </>
      }
    />
  );
}

const RATES = {
  EUR: { perKw: { min: 600, max: 1800, step: 50, start: 1000 }, battery: { min: 3000, max: 9000, step: 100, start: 6200 } },
  PLN: { perKw: { min: 2500, max: 8000, step: 100, start: 4500 }, battery: { min: 14000, max: 40000, step: 500, start: 27500 } },
};

export function PriceRangeDemo() {
  const { t, lang } = useLanguage();
  const { currency, money } = useMoney();
  const copy = t.industries.solar;
  const { start: perKwStart, ...perKwRange } = RATES[currency].perKw;
  const { start: batteryStart, ...batteryRange } = RATES[currency].battery;
  const [usage, setUsage] = useState(4000);
  const [flat, setFlat] = useState(false);
  const [battery, setBattery] = useState(false);
  const [perKw, setPerKw] = useState(perKwStart);
  const [batteryPrice, setBatteryPrice] = useState(batteryStart);

  const size = Math.ceil(usage / 500) / 2;
  const price = size * perKw * (flat ? 1.1 : 1) + (battery ? batteryPrice : 0);
  const about = (factor: number) => money(Math.round((price * factor) / 100) * 100);
  const number = (value: number) => new Intl.NumberFormat(lang, { useGrouping: "always" } as Intl.NumberFormatOptions).format(value);

  return (
    <Panes
      left={
        <>
          <h3 className="title text-xl">{copy.customer}</h3>
          <div className="mt-4">
            <Slider
              label={copy.usage}
              text={`${number(usage)}\u00a0kWh`}
              min={2000}
              max={12000}
              step={500}
              value={usage}
              onChange={setUsage}
            />
          </div>
          <fieldset className="mt-5">
            <legend>{copy.roof}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={flat === value}
                  onClick={() => setFlat(value)}
                  className="flex min-h-12 items-center justify-center gap-3 rounded-lg border border-field px-3 font-semibold hover:border-ink aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
                >
                  <svg viewBox="0 0 32 20" className="w-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d={value ? "M3 7H29M6 7V19H26V7" : "M2 11L16 2L30 11M6 9V19H26V9"} />
                  </svg>
                  {value ? copy.flat : copy.pitched}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="mt-5 flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              checked={battery}
              onChange={(event) => setBattery(event.target.checked)}
              className="size-5 shrink-0 accent-accent"
            />
            {copy.battery}
          </label>
          <dl className="mt-5 border-t border-line pt-5" aria-live="polite">
            <dt>{copy.range}</dt>
            <dd className="title text-[clamp(1.6rem,3.4vw,2.5rem)] tabular-nums text-ok">
              <span className="whitespace-nowrap">{about(0.9)}</span> – <span className="whitespace-nowrap">{about(1.1)}</span>
            </dd>
            <dt className="mt-3 inline text-muted">{copy.system}: </dt>
            <dd className="inline font-semibold tabular-nums">{number(size)}&nbsp;kW</dd>
          </dl>
        </>
      }
      right={
        <>
          <h3 className="title text-xl">{copy.rates}</h3>
          <div className="mt-4 space-y-4">
            <Slider label={copy.perKw} text={money(perKw)} {...perKwRange} value={perKw} onChange={setPerKw} />
            <Slider
              label={copy.batteryPrice}
              text={money(batteryPrice)}
              {...batteryRange}
              value={batteryPrice}
              onChange={setBatteryPrice}
            />
          </div>
          <p className="mt-6 text-[0.9375rem] leading-snug text-muted">{copy.basis}</p>
        </>
      }
    />
  );
}
