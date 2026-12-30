"use client";

import { useInView } from "framer-motion";
import * as m from "framer-motion/m";
import { Check, Link2, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { Rise, SectionHeader } from "./kinetic";
import type { ClinicColour } from "./WorkMockups";

const loading = () => <div className="h-[560px] bg-raised" />;
const Preview = dynamic(() => import("./WorkMockups").then((file) => file.KlinikaMockup), { loading });

const LAUNCH = 5;
// Days and hours left on each evening of the sample sprint, and at midday on day 4.
const TIME_LEFT = [
  [2, 23],
  [1, 23],
  [0, 23],
  [0, 5],
];
const COLOURS: { id: ClinicColour; colour: string }[] = [
  { id: "green", colour: "#1f5a46" },
  { id: "navy", colour: "#24477f" },
];

/** A sample of the private room a client gets. Everything in it is invented and stays in the browser. */
export function LiveRoom() {
  const { t, lang } = useLanguage();
  const copy = t.room;
  const [stage, setStage] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [main, setMain] = useState<ClinicColour>("green");
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, margin: "600px 0px" });

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setStage(stage + 1);
      if (stage + 1 === LAUNCH) setPlaying(false);
    }, 2400);
    return () => clearTimeout(timer);
  }, [playing, stage]);

  const { done, next } = copy.stages[stage - 1];
  const live = stage === LAUNCH;
  const name = (n: number) => (n === LAUNCH ? copy.launch : fill(copy.day, { n: String(n) }));
  const unit = (value: number, kind: "day" | "hour") =>
    new Intl.NumberFormat(lang, { style: "unit", unit: kind, unitDisplay: "long" }).format(value);
  const [days, hours] = TIME_LEFT[stage - 1] ?? [0, 0];
  const timeLeft = live ? copy.live : [days > 0 && unit(days, "day"), unit(hours, "hour")].filter(Boolean).join(" ");

  const choice = stage > 1 && stage < LAUNCH - 1 && (
    <fieldset>
      <legend className="title text-lg">{copy.choice.title}</legend>
      <p className="mt-2 text-[0.9375rem] leading-snug text-muted">{copy.choice.body}</p>
      <div className="mt-4 grid max-w-sm grid-cols-2 gap-2.5">
        {COLOURS.map(({ id, colour }) => (
          <button
            key={id}
            type="button"
            aria-pressed={main === id}
            onClick={() => setMain(id)}
            className="flex min-h-11 items-center gap-2.5 rounded-lg border border-field px-3 font-semibold hover:border-ink aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
          >
            <span aria-hidden="true" className="size-5 rounded-sm" style={{ background: colour }} />
            {copy.choice[id]}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section id="room" className="border-y border-line">
      <SectionHeader title={copy.title} intro={copy.intro} shape="crane" />
      <div className="border-t border-line bg-bg pb-24 pt-10 md:pb-28">
        <div className="shell">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-10">
            <p className="max-w-[72ch] text-muted">
              <strong className="mr-2 inline-block rounded-md bg-ink px-2.5 py-0.5 text-sm font-semibold text-bg">{copy.demo}</strong>
              {copy.note}
            </p>
            <Button
              variant="secondary"
              className="shrink-0"
              onClick={() => {
                if (!playing) setStage(1);
                setPlaying(!playing);
              }}
            >
              {playing ? <Pause className="size-[18px]" aria-hidden="true" /> : <Play className="size-[18px]" aria-hidden="true" />}
              {playing ? copy.pause : copy.play}
            </Button>
          </div>

          <Rise>
            <div ref={ref} className="slab overflow-hidden rounded-xl border border-field bg-bg">
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 p-5 md:p-7">
                <div>
                  <h3 className="title text-2xl">Klinika Wilanów</h3>
                  <p className="mt-1 flex items-center gap-2 text-[0.9375rem] text-muted">
                    <Link2 className="size-4 shrink-0" aria-hidden="true" />
                    {copy.link}
                  </p>
                </div>
                <div className="md:text-right">
                  <p className="text-[0.9375rem] text-muted">{live ? copy.launch : copy.countdown}</p>
                  <p className="overflow-hidden">
                    <m.span
                      key={`${stage}${lang}`}
                      className={`title block text-[clamp(1.6rem,3.4vw,2.5rem)] tabular-nums ${live ? "text-ok" : ""}`}
                      initial={{ y: "100%" }}
                      animate={{ y: 0 }}
                      transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                    >
                      {timeLeft}
                    </m.span>
                  </p>
                </div>
              </div>

              <div role="group" aria-label={copy.days} className="grid grid-cols-2 gap-px border-y border-line bg-line sm:grid-cols-5">
                {copy.stages.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={stage === i + 1}
                    onClick={() => {
                      setPlaying(false);
                      setStage(i + 1);
                    }}
                    className="relative min-h-12 bg-bg max-sm:last:col-span-2 px-2 py-3 font-semibold text-muted -outline-offset-2 transition-colors hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink"
                  >
                    {name(i + 1)}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-1 origin-left transition-transform duration-500 ${i + 1 <= stage ? "scale-x-100" : "scale-x-0"} ${live ? "bg-ok" : "bg-accent"}`}
                    />
                  </button>
                ))}
              </div>

              <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="flex min-w-0 flex-col border-line lg:border-r">
                  <p className="flex items-center gap-2.5 border-b border-line px-5 py-2.5 text-[0.9375rem] md:px-7">
                    <span aria-hidden="true" className={`size-2.5 rounded-full ${live ? "bg-ok" : "bg-accent"}`} />
                    {live ? copy.online : copy.preview}
                  </p>
                  {/* On small screens the choice sits right above the page it changes. */}
                  {choice && <div className="border-b border-line p-5 md:px-7 lg:hidden">{choice}</div>}
                  <div className="grid grow grid-cols-[minmax(0,1fr)]">{near ? <Preview stage={stage} colour={main} /> : loading()}</div>
                </div>

                <div className="flex flex-col gap-8 p-5 md:p-7">
                  <div>
                    <h4 className="title text-lg">{copy.done}</h4>
                    <ul className="mt-3 space-y-2.5">
                      {done.map((item, i) => (
                        <m.li
                          key={`${stage}${item}`}
                          className="flex gap-3 leading-snug"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.3, delay: i * 0.12 }}
                        >
                          <Check className="mt-0.5 size-[18px] shrink-0 text-ok" aria-hidden="true" />
                          {item}
                        </m.li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="title text-lg">{copy.next}</h4>
                    <p className="mt-2 leading-snug text-muted">{next}</p>
                  </div>
                  {choice && <div className="mt-auto hidden border-t border-line pt-6 lg:block">{choice}</div>}
                </div>
              </div>
              <p aria-live="polite" className="sr-only">
                {playing ? "" : `${name(stage)}. ${live ? "" : `${copy.countdown}: `}${timeLeft}`}
              </p>
            </div>
          </Rise>

          <div className="mt-16 grid gap-3 md:mt-20 md:grid-cols-[auto_1fr] md:items-baseline md:gap-12">
            <h3 className="title text-[clamp(1.75rem,2.6vw,2.25rem)]">{copy.promise.title}</h3>
            <p className="max-w-[62ch] text-lg text-muted">{copy.promise.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
