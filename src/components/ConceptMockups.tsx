"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/pricing";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";

/* Working previews for the newer concepts. Same rules as WorkMockups.tsx: own colours, sample data. */

type FlatStatus = "free" | "reserved" | "sold";

// Top floor first, four apartments per floor.
const FLATS: FlatStatus[][] = [
  ["free", "sold", "free", "reserved"],
  ["sold", "free", "sold", "free"],
  ["free", "reserved", "free", "sold"],
  ["sold", "sold", "free", "free"],
];
const FLAT_AREAS = [48, 63, 74, 39];
const FLAT_ROOMS = [2, 3, 4, 2];

const WALLS = {
  brick: { wall: "#a84f38", roof: "#7c3a2a" },
  green: { wall: "#4d6b57", roof: "#33493b" },
};
export type Facade = keyof typeof WALLS;

const Bar = ({ className }: { className: string }) => <span className={`block bg-[#1d2b33]/20 ${className}`} />;

/**
 * `stage` lets the Live Build Room show the site half built:
 * 1 wireframe, 2 colours and type, 3 apartments, 4 enquiries, 5 languages. The default is the finished site.
 */
export function TopolaMockup({ stage = 6, facade = "brick" }: { stage?: number; facade?: Facade }) {
  const { t } = useLanguage();
  const copy = t.mock.topola;
  const [picked, setPicked] = useState<[number, number]>([0, 2]);
  const [asked, setAsked] = useState(false);
  const [row, col] = picked;
  const floor = FLATS.length - row;
  const status = FLATS[row][col];

  const wireframe = stage === 1;

  return (
    <div className={`@container flex min-h-[400px] flex-col text-[#1d2b33] transition-colors duration-500 ${wireframe ? "bg-[#eef0f2]" : "bg-[#cfe3ee]"}`}>
      <div className="flex min-h-11 items-end justify-between px-5 @2xl:px-8">
        {wireframe ? <Bar className="h-5 w-24" /> : <p className="text-lg font-bold">Topola 9</p>}
        {stage === 5 && <p className="text-sm font-bold">PL / EN / DE</p>}
      </div>
      <div className="grid grow @2xl:grid-cols-[1.25fr_1fr]">
        <div className="relative mt-3 px-5 @2xl:order-2 @2xl:self-end @2xl:pl-0 @2xl:pr-8">
          <div
            className={`mx-auto h-4 w-[86%] transition-colors duration-500 ${wireframe ? "border-2 border-b-0 border-dashed border-[#77818c]" : ""}`}
            style={wireframe ? undefined : { background: WALLS[facade].roof }}
          />
          <div
            className={`border-2 border-b-0 px-3 pb-0 pt-3 transition-colors duration-500 @2xl:px-4 ${wireframe ? "border-dashed border-[#77818c]" : "border-transparent"}`}
            style={wireframe ? undefined : { background: WALLS[facade].wall, borderColor: WALLS[facade].wall }}
          >
            {FLATS.map((flats, r) => (
              <div key={r} className="mb-3 grid grid-cols-4 gap-2 @2xl:gap-3">
                {flats.map((flat, c) => {
                  const number = `${FLATS.length - r}0${c + 1}`;
                  const active = r === row && c === col;
                  if (stage < 3) {
                    return (
                      <span
                        key={c}
                        className={`h-14 @2xl:h-[68px] ${wireframe ? "border-2 border-dashed border-[#77818c]" : "border-b-[6px] border-[#f3dccf] bg-[#fff8e8]"}`}
                      />
                    );
                  }
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={flat === "sold"}
                      aria-pressed={active}
                      aria-label={`${copy.flat} ${number}, ${copy[flat]}`}
                      onClick={() => {
                        setPicked([r, c]);
                        setAsked(false);
                      }}
                      className={`relative h-14 border-b-[6px] text-sm font-bold outline-offset-2 outline-[#1d2b33] @2xl:h-[68px] ${
                        active
                          ? "border-[#1d2b33] bg-[#ffe27a] text-[#1d2b33]"
                          : flat === "free"
                            ? "border-[#f3dccf] bg-[#fff8e8] text-[#1d2b33] hover:bg-[#ffe27a]"
                            : flat === "reserved"
                              ? "border-[#f3dccf] bg-[#e9b9a6] text-[#1d2b33] hover:bg-[#ffe27a]"
                              : "border-[#7c3a2a] bg-[#5c2a1e] text-[#f3dccf]"
                      }`}
                    >
                      {number}
                    </button>
                  );
                })}
              </div>
            ))}
            <div className={`mx-auto h-9 w-14 rounded-t-full ${wireframe ? "border-2 border-b-0 border-dashed border-[#77818c]" : "bg-[#1d2b33]"}`} />
          </div>
        </div>
        <div className="p-5 @2xl:p-8 @2xl:pt-10">
          {wireframe ? (
            <div className="space-y-2.5">
              <Bar className="h-7 w-4/5" />
              <Bar className="h-7 w-1/2" />
            </div>
          ) : (
            <p className="text-3xl font-bold leading-tight tracking-tight">{copy.pick}</p>
          )}
          {stage < 3 ? (
            <div aria-hidden="true" className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
              {FLAT_AREAS.map((area) => (
                <div key={area} className="space-y-2">
                  <Bar className="h-3 w-1/2" />
                  <Bar className="h-5 w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {(
                  [
                    ["free", "#fff8e8"],
                    ["reserved", "#e9b9a6"],
                    ["sold", "#5c2a1e"],
                  ] as const
                ).map(([key, colour]) => (
                  <li key={key} className="flex items-center gap-2">
                    <span className="size-3.5 border border-[#1d2b33]" style={{ background: colour }} />
                    {copy[key]}
                  </li>
                ))}
              </ul>
              <dl className="mt-6 grid grid-cols-2 gap-x-6 border-t-2 border-[#1d2b33]">
                {[
                  [copy.flat, `${floor}0${col + 1}`],
                  [copy.floor, String(floor)],
                  [copy.rooms, String(FLAT_ROOMS[col])],
                  [copy.area, `${FLAT_AREAS[col] + floor} m²`],
                ].map(([label, value]) => (
                  <div key={label} className="border-b border-[#1d2b33]/30 py-2">
                    <dt className="text-sm">{label}</dt>
                    <dd className="text-xl font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {stage < 4 ? (
            <div className="mt-5 h-12 border-2 border-dashed border-[#77818c]" />
          ) : (
            <button
              type="button"
              disabled={asked || status !== "free"}
              onClick={() => setAsked(true)}
              className="mt-5 min-h-12 w-full bg-[#1d2b33] px-4 font-bold text-white outline-offset-2 outline-[#a84f38] hover:bg-[#7c3a2a] disabled:bg-[#b4cbd8] disabled:text-[#1d2b33]"
            >
              {asked ? copy.asked : status === "free" ? copy.ask : copy.reserved}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Position in percent of the room, and how many people each table seats.
const TABLES = [
  { x: 14, y: 24, seats: 2 },
  { x: 40, y: 22, seats: 2 },
  { x: 76, y: 28, seats: 6 },
  { x: 20, y: 72, seats: 4 },
  { x: 52, y: 70, seats: 4 },
  { x: 84, y: 76, seats: 2 },
];

export function SzczawMockup() {
  const { t } = useLanguage();
  const copy = t.mock.szczaw;
  const [guests, setGuests] = useState(2);
  const [table, setTable] = useState<number | null>(3);
  const [booked, setBooked] = useState(false);

  return (
    <div className="@container min-h-[400px] bg-[#26351f] text-[#f7efd9]">
      <div className="grid gap-5 p-5 @2xl:grid-cols-[1fr_1.35fr] @2xl:gap-9 @2xl:p-8">
        <div className="flex flex-col">
          <p className="font-serif text-lg italic text-[#efb94a]">Szczaw &amp; Miód</p>
          <p className="mt-3 max-w-[11ch] font-serif text-4xl leading-[1.05] @2xl:mt-8 @2xl:text-5xl">{copy.lead}</p>
          <div className="mt-5 @2xl:mt-auto">
            <p className="text-sm">{copy.guests}</p>
            <div className="mt-2 flex gap-2">
              {[2, 4, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={guests === n}
                  onClick={() => {
                    setGuests(n);
                    setTable(null);
                    setBooked(false);
                  }}
                  className="size-11 rounded-full border border-[#efb94a] font-serif text-lg outline-offset-2 outline-[#efb94a] aria-pressed:bg-[#efb94a] aria-pressed:text-[#26351f]"
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <div className="relative h-60 border border-[#efb94a]/60 bg-[#31452a] @2xl:h-72">
            {TABLES.map((item, i) => (
              <button
                key={i}
                type="button"
                disabled={item.seats < guests}
                aria-pressed={table === i}
                aria-label={`${copy.table} ${i + 1}, ${fill(copy.seats, { n: String(item.seats) })}`}
                onClick={() => {
                  setTable(i);
                  setBooked(false);
                }}
                className={`absolute grid h-12 -translate-x-1/2 -translate-y-1/2 place-items-center border-2 border-[#f7efd9] bg-[#f7efd9] font-serif text-lg text-[#26351f] outline-offset-2 outline-[#efb94a] hover:border-[#efb94a] disabled:border-[#7f9474] disabled:bg-transparent disabled:text-[#c3d1ba] aria-pressed:border-[#efb94a] aria-pressed:bg-[#efb94a] ${
                  item.seats === 2 ? "w-12 rounded-full" : item.seats === 4 ? "w-14 rounded-xl @2xl:w-16" : "w-16 rounded-xl @2xl:w-28"
                }`}
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={table === null || booked}
            onClick={() => setBooked(true)}
            className="mt-3 min-h-12 w-full bg-[#efb94a] px-4 font-serif text-lg text-[#26351f] outline-offset-2 outline-[#f7efd9] hover:bg-[#f7efd9] disabled:bg-[#31452a] disabled:text-[#f7efd9]"
          >
            {table === null ? copy.choose : booked ? fill(copy.done, { n: String(table + 1) }) : copy.book}
          </button>
        </div>
      </div>
    </div>
  );
}

const SHIPMENTS = [
  { id: "KG-4471", from: "Gdynia", to: "Rotterdam", stage: 2, eta: "14:20" },
  { id: "KG-4468", from: "Łódź", to: "Lyon", stage: 1, eta: "08:45" },
  { id: "KG-4459", from: "Wrocław", to: "Hamburg", stage: 3, eta: "11:05" },
];
// Points along the drawn route, one per stage.
const STOPS = [
  [36, 118],
  [190, 62],
  [352, 104],
  [504, 40],
];

export function KargoriaMockup() {
  const { t } = useLanguage();
  const copy = t.mock.kargoria;
  const [index, setIndex] = useState(0);
  const [stages, setStages] = useState(SHIPMENTS.map((shipment) => shipment.stage));
  const shipment = SHIPMENTS[index];
  const stage = stages[index];
  const [x, y] = STOPS[stage];

  return (
    <div className="@container min-h-[400px] bg-[#e4e8ec] text-[#12203a]">
      <div className="flex items-center justify-between gap-4 bg-[#12203a] px-5 py-3.5 text-white @2xl:px-7">
        <p className="font-extrabold tracking-tight">KARGORIA</p>
        <p className="text-sm">
          {copy.shipments}: {SHIPMENTS.length}
        </p>
      </div>
      <div className="grid @2xl:grid-cols-[220px_1fr]">
        <div className="flex overflow-x-auto border-b border-[#b8c1cc] @2xl:block @2xl:border-b-0 @2xl:border-r">
          {SHIPMENTS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
              className="w-44 shrink-0 border-r border-[#b8c1cc] px-4 py-3 text-left outline-offset-[-3px] outline-[#12203a] hover:bg-white aria-pressed:bg-[#ffc62b] @2xl:w-full @2xl:border-b @2xl:border-r-0 @2xl:px-5 @2xl:py-4"
            >
              <span className="block font-bold tabular-nums">{item.id}</span>
              <span className="block text-sm">
                {item.from} → {item.to}
              </span>
            </button>
          ))}
        </div>
        <div className="p-4 @2xl:p-7">
          <svg viewBox="0 -12 540 172" className="block h-auto w-full" aria-hidden="true">
            <path d="M36 118C90 60 130 40 190 62S290 130 352 104 450 40 504 40" fill="none" stroke="#9aa7b6" strokeWidth="5" strokeDasharray="2 11" strokeLinecap="round" />
            {STOPS.map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="9" fill={i <= stage ? "#12203a" : "#e4e8ec"} stroke="#12203a" strokeWidth="3.5" />
            ))}
            <g className="transition-transform duration-500 ease-out" style={{ transform: `translate(${x - 27}px, ${y - 46}px)` }}>
              <path d="M0 4H34V28H0Z" fill="#ffc62b" stroke="#12203a" strokeWidth="2.5" />
              <path d="M34 11H46L54 20V28H34Z" fill="#fff" stroke="#12203a" strokeWidth="2.5" />
              <circle cx="11" cy="29" r="5" fill="#12203a" />
              <circle cx="43" cy="29" r="5" fill="#12203a" />
            </g>
            <text x="36" y="150" textAnchor="middle" fontSize="15" fontWeight="650" fill="#12203a">
              {shipment.from}
            </text>
            <text x="500" y="74" textAnchor="middle" fontSize="15" fontWeight="650" fill="#12203a">
              {shipment.to}
            </text>
          </svg>
          <ol className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm @2xl:grid-cols-4">
            {copy.stages.map((label, i) => (
              <li
                key={label}
                aria-current={i === stage ? "step" : undefined}
                className={`border-t-4 pt-1.5 ${i <= stage ? "border-[#12203a]" : "border-[#b8c1cc]"} ${i === stage ? "font-bold" : ""}`}
              >
                {label}
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <dl className="flex gap-7">
              <div>
                <dt className="text-sm">{copy.eta}</dt>
                <dd className="text-xl font-bold tabular-nums">{shipment.eta}</dd>
              </div>
              <div>
                <dt className="text-sm">{copy.load}</dt>
                <dd className="text-xl font-bold">{copy.loads[index]}</dd>
              </div>
            </dl>
            <button
              type="button"
              disabled={stage === STOPS.length - 1}
              onClick={() => setStages((list) => list.map((value, i) => (i === index ? value + 1 : value)))}
              className="min-h-11 bg-[#12203a] px-5 font-bold text-white outline-offset-2 outline-[#12203a] hover:bg-[#ffc62b] hover:text-[#12203a] disabled:bg-[#b8c1cc] disabled:text-[#12203a]"
            >
              {stage === STOPS.length - 1 ? copy.stages[stage] : copy.advance}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const WORDS = ["el puente", "el mar", "el pan"];

export function LekcjoMockup() {
  const { t } = useLanguage();
  const copy = t.mock.lekcjo;
  const [word, setWord] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const finished = word === WORDS.length;
  const right = answer === word;
  const done = finished ? WORDS.length : word + (right ? 1 : 0);

  return (
    <div className="@container min-h-[400px] bg-[#ff8a73] text-[#231942]">
      <div className="flex items-center justify-between gap-4 px-5 py-4 @2xl:px-8">
        <p className="text-xl font-extrabold tracking-tight">lekcjo</p>
        <p className="text-sm font-semibold">{copy.lesson}</p>
      </div>
      <div className="px-5 pb-7 @2xl:px-8">
        <div className="flex gap-2" aria-hidden="true">
          {WORDS.map((item, i) => (
            <span key={item} className={`h-3 flex-1 rounded-full transition-colors ${i < done ? "bg-[#231942]" : "bg-[#ffd1c7]"}`} />
          ))}
        </div>
        <div className="mt-5 rounded-3xl bg-[#fff6e9] p-5 @2xl:p-8">
          {finished ? (
            <div className="grid min-h-60 place-content-center justify-items-center gap-5 text-center">
              <p className="text-4xl font-extrabold tracking-tight">{copy.finished}</p>
              <button
                type="button"
                onClick={() => {
                  setWord(0);
                  setAnswer(null);
                }}
                className="min-h-12 rounded-full bg-[#231942] px-6 font-bold text-white outline-offset-2 outline-[#231942]"
              >
                {copy.again}
              </button>
            </div>
          ) : (
            <>
              <p className="text-[1.7rem] font-extrabold leading-tight tracking-tight @2xl:text-4xl">{fill(copy.question, { word: WORDS[word] })}</p>
              <div className="mt-5 grid gap-2.5 @2xl:grid-cols-3">
                {copy.options.map((option, i) => {
                  const chosen = answer === i;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={chosen}
                      disabled={right && !chosen}
                      onClick={() => setAnswer(i)}
                      className={`min-h-13 rounded-2xl border-2 border-[#231942] px-4 text-lg font-bold outline-offset-2 outline-[#231942] @2xl:min-h-20 ${
                        chosen ? (right ? "bg-[#8fdcb0]" : "bg-[#ffb3a3]") : "bg-white enabled:hover:bg-[#ffd86b]"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex min-h-12 flex-wrap items-center justify-between gap-3">
                <p aria-live="polite" className="font-bold">
                  {answer === null ? "" : right ? copy.right : copy.wrong}
                </p>
                {right && (
                  <button
                    type="button"
                    onClick={() => {
                      setWord((value) => value + 1);
                      setAnswer(null);
                    }}
                    className="min-h-12 rounded-full bg-[#231942] px-6 font-bold text-white outline-offset-2 outline-[#231942]"
                  >
                    {copy.next}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const PANEL_COLUMNS = 9;

export function DachowattMockup() {
  const { t, lang } = useLanguage();
  const copy = t.mock.dachowatt;
  const [area, setArea] = useState(48);
  // Sample assumptions: 2.4 m² of roof per panel, 0.45 kW each, 1,000 kWh a year per kW, €0.18 saved per kWh.
  const panels = Math.floor(area / 2.4);
  const power = panels * 0.45;
  const saving = Math.round((power * 1000 * 0.18) / 10) * 10;

  return (
    <div className="@container min-h-[400px] bg-[#ffd23f] text-[#14283c]">
      <div className="grid @2xl:min-h-[400px] @2xl:grid-cols-[1fr_1.15fr]">
        <div className="p-5 @2xl:p-8">
          <p className="font-extrabold tracking-tight">Dachowatt</p>
          <p className="mt-4 max-w-[12ch] text-4xl font-extrabold leading-[1.04] tracking-tight @2xl:mt-7">{copy.lead}</p>
          <label className="mt-6 block">
            <span className="flex justify-between font-semibold">
              {copy.area} <span className="tabular-nums">{area} m²</span>
            </span>
            <input
              type="range"
              min={20}
              max={108}
              step={4}
              value={area}
              onChange={(event) => setArea(Number(event.target.value))}
              className="mt-2 h-8 w-full cursor-pointer accent-[#14283c] outline-offset-2 outline-[#14283c]"
            />
          </label>
        </div>
        <div className="flex flex-col justify-end">
          <svg viewBox="0 0 400 210" className="block h-auto w-full" aria-hidden="true">
            <path d="M286 30H322V90H286Z" fill="#a33b2a" />
            <path d="M70 50H330L396 176H4Z" fill="#c9503a" />
            <path d="M22 176H378V210H22Z" fill="#fff4cf" />
            {/* The roof plane is sheared outwards from its middle, so panels follow the slope. */}
            {Array.from({ length: 45 }, (_, i) => {
              const row = Math.floor(i / PANEL_COLUMNS);
              const col = i % PANEL_COLUMNS;
              const at = (r: number, c: number) => {
                const width = 236 + r * 23;
                return `${200 - width / 2 + (width / PANEL_COLUMNS) * c},${60 + r * 22}`;
              };
              return (
                <polygon
                  key={i}
                  points={`${at(row, col)} ${at(row, col + 0.92)} ${at(row + 0.88, col + 0.92)} ${at(row + 0.88, col)}`}
                  fill="#14283c"
                  stroke="#5fa8d8"
                  strokeWidth="1"
                  className="transition-opacity duration-300"
                  opacity={i < panels ? 1 : 0}
                />
              );
            })}
          </svg>
          <dl aria-live="polite" className="grid grid-cols-3 bg-[#14283c] text-white">
            {[
              [copy.panels, String(panels)],
              [copy.power, `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(power)} kW`],
              [copy.saving, formatPrice(saving, "EUR", lang)],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col justify-between px-2.5 py-4 @2xl:px-5">
                <dt className="text-sm leading-snug">{label}</dt>
                <dd className="mt-1 whitespace-nowrap text-lg font-bold tabular-nums text-[#ffd23f] @2xl:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
