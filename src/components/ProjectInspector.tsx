"use client";

import { useReducedMotion, useSpring } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowRight, Check, Monitor, RotateCcw, RotateCw, Smartphone, Square } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { formatPrice, calculateQuote } from "@/lib/pricing";
import type { PROJECTS } from "@/lib/projects";
import { launchTier } from "@/lib/tier";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { MOCKUPS } from "./ProjectMockup";

const FRAMES = {
  desktop: { width: 920, height: 520 },
  mobile: { width: 340, height: 620 },
};
type View = keyof typeof FRAMES;

const SPRING = { stiffness: 140, damping: 20 };
const DRAG_START = 6; // pixels before a press becomes a drag, so that buttons inside keep working
const TOOL = "grid size-11 place-items-center rounded-lg border border-line bg-bg hover:border-field";

/** A project on a stage: turn it by dragging or with the buttons, and use the interface while it is turned. */
export function ProjectInspector({ project, onClose }: { project: (typeof PROJECTS)[number]; onClose: () => void }) {
  const { t, lang } = useLanguage();
  const copy = t.work.items[project.id];
  const Mockup = MOCKUPS[project.id];
  const reduced = useReducedMotion();

  const stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<View>(() => (matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop"));
  const rotateX = useSpring(reduced ? 0 : 16, SPRING);
  const rotateY = useSpring(reduced ? 0 : -46, SPRING);
  const angle = useRef({ x: 6, y: -20 });
  const drag = useRef<{ id: number; x: number; y: number; from: { x: number; y: number }; active: boolean } | null>(null);
  const dragged = useRef(false);

  const turn = (x: number, y: number) => {
    angle.current = { x: Math.min(35, Math.max(-35, x)), y: Math.min(62, Math.max(-62, y)) };
    if (reduced) {
      rotateX.jump(angle.current.x);
      rotateY.jump(angle.current.y);
    } else {
      rotateX.set(angle.current.x);
      rotateY.set(angle.current.y);
    }
  };

  useEffect(() => {
    const swing = setTimeout(() => turn(reduced ? 0 : 6, reduced ? 0 : -20), 120);
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setRoom({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => {
      clearTimeout(swing);
      observer.disconnect();
    };
    // Swings into place once, when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragged.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: { ...angle.current }, active: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (!start.active) {
      if (Math.hypot(x, y) < DRAG_START) return;
      start.active = dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    turn(start.from.x - (event.pointerType === "mouse" ? y * 0.22 : 0), start.from.y + x * 0.32);
  };
  const endDrag = () => {
    drag.current = null;
  };

  const frame = FRAMES[view];
  const scale = Math.min(1, (room.width * 0.86) / frame.width, (room.height * 0.86) / frame.height);
  const { track, total } = calculateQuote(project.tier.track, project.tier.addons, lang === "pl" ? "PLN" : "EUR");
  const facts = [
    [t.work.type, copy.type],
    [t.work.sprint, copy.sprint],
    [t.work.stack, project.stack],
  ];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-10">
      <div>
        <div
          ref={stage}
          data-stage=""
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={(event) => {
            // A drag that ends on a button must not press it.
            if (dragged.current) event.stopPropagation();
            dragged.current = false;
          }}
          className="stage relative h-[min(62svh,600px)] cursor-grab touch-pan-y select-none overflow-hidden rounded-xl border border-line bg-surface [perspective:1500px] active:cursor-grabbing"
        >
          {/* The flat wrapper would catch clicks meant for the half of the device that is turned away. */}
          {room.width > 0 && (
            <div
              style={{ scale, margin: `${-frame.height / 2}px 0 0 ${-frame.width / 2}px` }}
              className="pointer-events-none absolute left-1/2 top-1/2 [transform-style:preserve-3d]"
            >
              <m.div
                className="pointer-events-auto relative [transform-style:preserve-3d]"
                style={{ rotateX, rotateY, width: frame.width, height: frame.height }}
              >
                {/* Thin plates behind the screen give the device its thickness. */}
                {[-6, -12, -18, -24].map((z) => (
                  <span
                    key={z}
                    aria-hidden="true"
                    className={`absolute -inset-3 border border-[#0b1220] bg-[#3a465a] ${view === "mobile" ? "rounded-[42px]" : "rounded-2xl"}`}
                    style={{ transform: `translateZ(${z}px)` }}
                  />
                ))}
                <div className={`absolute -inset-3 bg-[#0b1220] ${view === "mobile" ? "rounded-[42px]" : "rounded-2xl"}`} />
                <div
                  key={view}
                  className={`absolute inset-0 overflow-y-auto overscroll-contain bg-white [transform:translateZ(1px)] [scrollbar-width:none] [&>div]:min-h-full ${view === "mobile" ? "rounded-[30px]" : "rounded-md"}`}
                >
                  <Mockup />
                </div>
              </m.div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label={t.work.view} className="flex rounded-lg border border-line p-0.5">
            {(["desktop", "mobile"] as const).map((option) => {
              const Icon = option === "desktop" ? Monitor : Smartphone;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={view === option}
                  onClick={() => setView(option)}
                  className="flex min-h-10 items-center gap-2 rounded-md px-3.5 text-[0.9375rem] font-semibold text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg"
                >
                  <Icon className="size-[18px]" aria-hidden="true" />
                  {t.work[option]}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className={TOOL}
              aria-label={t.work.left}
              title={t.work.left}
              onClick={() => turn(angle.current.x, angle.current.y - 18)}
            >
              <RotateCcw className="size-5" aria-hidden="true" />
            </button>
            <button type="button" className={TOOL} aria-label={t.work.front} title={t.work.front} onClick={() => turn(0, 0)}>
              <Square className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={TOOL}
              aria-label={t.work.right}
              title={t.work.right}
              onClick={() => turn(angle.current.x, angle.current.y + 18)}
            >
              <RotateCw className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted">{t.work.drag}</p>
      </div>

      <div>
        <p className="text-lg leading-snug">{copy.summary}</p>
        <h3 className="mt-6 font-semibold">{t.work.built}</h3>
        <ul className="mt-3 space-y-2">
          {copy.built.map((item) => (
            <li key={item} className="flex gap-3 leading-snug">
              <Check className="mt-0.5 size-[18px] shrink-0 text-ok" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <dl className="mt-6 border-t border-line">
          {facts.map(([label, value]) => (
            <div key={label} className="border-b border-line py-2.5">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-medium leading-snug">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 rounded-xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">{t.work.tier}</p>
          <p className="title mt-1 text-xl">{t.quote.tracks[track.id].name}</p>
          <ul className="mt-1 text-[0.9375rem] leading-snug text-muted">
            {project.tier.addons.map((addon) => (
              <li key={addon}>+ {t.quote.addons[addon].name}</li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="title text-2xl tabular-nums">
              {track.from && <span className="text-sm font-medium text-muted">{t.quote.from} </span>}
              {formatPrice(total, lang === "pl" ? "PLN" : "EUR", lang)}
            </span>
            <span className="text-[0.9375rem] font-semibold text-ok">{fill(t.quote.days, { n: track.days })}</span>
          </p>
          <Button
            className="mt-4 w-full"
            onClick={() => {
              onClose();
              // Closing gives focus and scrolling back to the page first.
              requestAnimationFrame(() => launchTier(project.tier));
            }}
          >
            {t.work.build}
            <ArrowRight className="size-[18px] shrink-0" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
