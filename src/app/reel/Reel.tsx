"use client";

import { useEffect, useState, type ComponentType } from "react";
import { DachowattMockup, KargoriaMockup, LekcjoMockup, SzczawMockup, TopolaMockup } from "@/components/ConceptMockups";
import { WaitingListDemo } from "@/components/IndustryDemos";
import { FinOpsMockup, KlinikaMockup, VeloceMockup } from "@/components/WorkMockups";
import { SCRIPTS } from "./scripts";

/*
 * Plays a working preview as a 9:16 video, one exact frame at a time.
 * scripts/reels.mjs opens /reel?v=<id> at 360 x 640 (3x) and calls window.reelFrame(n).
 */

const VIEWS: Record<string, ComponentType> = {
  waitlist: WaitingListDemo,
  topola: TopolaMockup,
  szczaw: SzczawMockup,
  dachowatt: DachowattMockup,
  kargoria: KargoriaMockup,
  lekcjo: LekcjoMockup,
  veloce: VeloceMockup,
  finops: FinOpsMockup,
  klinika: KlinikaMockup,
};

const FPS = 30;
const TOP = 212; // bottom of the headline panel
const TRAVEL = 0.55; // seconds the pointer needs to reach a button

const wait = () => new Promise<void>((done) => setTimeout(done, 0));
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

function find(root: HTMLElement, on: string): HTMLElement {
  if (on === "top") return root;
  let hit: Element | null | undefined;
  if (on.startsWith("css:")) hit = root.querySelector(on.slice(4));
  else {
    const buttons = [...root.querySelectorAll<HTMLButtonElement>("button")];
    hit = on.startsWith("aria:")
      ? buttons.find((b) => b.getAttribute("aria-label")?.startsWith(on.slice(5)))
      : (buttons.find((b) => b.textContent?.trim() === on && !b.disabled) ?? buttons.find((b) => b.textContent?.trim().startsWith(on)));
  }
  if (!hit) throw new Error(`Nothing found for "${on}"`);
  return hit as HTMLElement;
}

function start(id: string) {
  const script = SCRIPTS[id];
  const world = document.getElementById("world")!;
  const head = document.getElementById("head")!;
  const dot = document.getElementById("dot")!;
  const ring = document.getElementById("ring")!;
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function () {
    focus.call(this, { preventScroll: true });
  };

  // Layout position inside the world, before the camera moves it.
  const place = (el: HTMLElement) => {
    const a = el.getBoundingClientRect();
    const w = world.getBoundingClientRect();
    const s = w.width / 360;
    return { x: (a.left - w.left + a.width / 2) / s, y: (a.top - w.top + a.height / 2) / s, w: a.width / s };
  };
  const thumb = (input: HTMLInputElement) => {
    const p = place(input);
    const part = (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min));
    return { x: p.x - p.w / 2 + 8 + part * (p.w - 16), y: p.y };
  };

  const cam = { y: 0, s: 1 };
  let strip: { el: HTMLElement; to: number } | null = null;
  let target = "";
  let zoom = 1;
  let pointer = { x: 330, y: 420 };
  let from = pointer;
  let pressed = -9;
  let shown = 0;
  const done = new Set<number>();
  const sounds: { t: number; kind: string }[] = [];
  const clocks = new WeakMap<Animation, number>();

  const moving = (t: number) => script.steps.some((s) => ("tap" in s || "slide" in s) && t >= s.at - TRAVEL && t <= s.at + 0.45);

  const say = (text: string, first: boolean) => {
    head.replaceChildren(
      ...text.split(" ").flatMap((word, i) => {
        const mask = document.createElement("span");
        mask.className = "reel-mask";
        const inner = document.createElement("span");
        inner.textContent = word;
        if (!first) {
          inner.className = "reel-word";
          inner.style.animationDelay = `${i * 40}ms`;
        }
        mask.append(inner);
        return [mask, document.createTextNode(" ")];
      }),
    );
  };

  const frame = async (n: number) => {
    const t = n / FPS;
    for (const [i, step] of script.steps.entries()) {
      if ("slide" in step) {
        if (t >= step.at - TRAVEL && t <= step.at + step.over + 1 / FPS) {
          const input = find(world, step.slide) as HTMLInputElement;
          if (!done.has(i)) {
            done.add(i);
            from = { ...pointer };
            input.dataset.from = input.value;
          }
          if (t >= step.at) {
            const start = Number(input.dataset.from);
            const part = ease((t - step.at) / step.over);
            const grid = Number(input.step);
            const next = String(Math.round((start + (step.to - start) * part) / grid) * grid);
            if (next !== input.value) {
              Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, next);
              input.dispatchEvent(new Event("input", { bubbles: true }));
              sounds.push({ t, kind: "tick" });
            }
            pressed = t;
          }
          const goal = thumb(input);
          const k = ease((t - step.at + TRAVEL) / TRAVEL);
          pointer = { x: from.x + (goal.x - from.x) * k, y: from.y + (goal.y - from.y) * k };
          shown = Math.min(1, shown + 0.2);
        }
      } else if ("tap" in step) {
        if (t >= step.at - TRAVEL && !done.has(i)) {
          const goal = place(find(world, step.tap));
          if (!done.has(1000 + i)) {
            done.add(1000 + i);
            from = { ...pointer };
          }
          const k = ease((t - step.at + TRAVEL) / TRAVEL);
          pointer = { x: from.x + (goal.x - from.x) * k, y: from.y + (goal.y - from.y) * k };
          shown = Math.min(1, shown + 0.2);
          if (t >= step.at) {
            done.add(i);
            pressed = t;
            sounds.push({ t, kind: "tap" });
            const button = find(world, step.tap);
            const row = button.parentElement!;
            if (row.scrollWidth > row.clientWidth && getComputedStyle(row).overflowX === "auto") {
              strip = { el: row, to: Math.max(0, button.offsetLeft + button.offsetWidth + 14 - row.clientWidth) };
            }
            button.click();
          }
        }
      } else if (t >= step.at && !done.has(i)) {
        done.add(i);
        if ("say" in step) say(step.say, n === 0);
        else {
          target = step.look;
          zoom = step.zoom ?? 1;
        }
      }
    }
    await wait();
    await wait();

    const world0 = world.getBoundingClientRect();
    const now = find(world, target).getBoundingClientRect();
    const aim = target === "top" ? 0 : (now.top - world0.top) / cam.s - 16;
    const rate = n === 0 ? 1 : 0.11;
    if (n === 0) cam.s = zoom;
    cam.y += (aim - cam.y) * rate;
    cam.s += (zoom - cam.s) * rate;
    const px = 180 - 180 * cam.s;
    const py = TOP - cam.y * cam.s;
    world.style.transform = `translate(${px}px, ${py}px) scale(${cam.s})`;
    if (strip) strip.el.scrollLeft += (strip.to - strip.el.scrollLeft) * 0.2;

    const since = t - pressed;
    const press = since < 0.3 ? 1 - 0.28 * (1 - since / 0.3) : 1;
    if (since > 0.45 && since < 5 && !moving(t)) shown = Math.max(0, shown - 0.12);
    dot.style.opacity = String(shown);
    dot.style.transform = `translate(${px + pointer.x * cam.s}px, ${py + pointer.y * cam.s}px) scale(${press})`;
    ring.style.opacity = since < 0.45 ? String(0.8 * (1 - since / 0.45)) : "0";
    ring.style.transform = `scale(${1 + Math.min(since, 0.45) * 3.4})`;

    for (const a of document.getAnimations()) {
      const at = clocks.has(a) ? clocks.get(a)! + 1000 / FPS : 0;
      clocks.set(a, at);
      a.pause();
      const end = Number(a.effect?.getComputedTiming().endTime ?? 0);
      if (at >= end) a.finish();
      else a.currentTime = at;
    }
  };

  Object.assign(window, { reelFrame: frame, reelInfo: { frames: Math.round(script.length * FPS), fps: FPS, sounds } });
}

export function Reel() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => setId(new URLSearchParams(location.search).get("v") ?? "topola"), []);
  useEffect(() => {
    if (id) start(id);
  }, [id]);
  if (!id) return null;
  const script = SCRIPTS[id];
  const View = VIEWS[id];
  return (
    <div className="fixed inset-0 z-[100] h-[640px] w-[360px] overflow-hidden" style={{ background: script.floor ?? script.bg }}>
      <style>{`
        .reel-mask { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: .14em; margin-bottom: -.14em; }
        .reel-mask > span { display: inline-block; }
        .reel-word { animation: reel-up .42s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes reel-up { from { transform: translateY(115%); } }
        [data-reel="finops"] .grid { grid-template-rows: auto 1fr; }
        nextjs-portal { display: none; }
      `}</style>
      <div id="world" data-reel={id} data-theme={script.light ? "light" : "dark"} className="absolute left-0 top-0 w-[360px] origin-top-left bg-bg text-ink" style={{ background: script.bg }}>
        <View />
      </div>
      <div id="dot" className="absolute -left-[17px] -top-[17px] size-[34px] rounded-full border-2 border-white bg-black/35 opacity-0 shadow-[0_2px_10px_rgb(0_0_0/0.35)]">
        <span id="ring" className="absolute -inset-[2px] rounded-full border-2 border-white bg-white/30 opacity-0" />
      </div>
      <div data-theme="dark" className="absolute inset-x-0 top-0 bg-[#09090b] px-[22px] text-[#f8fafc]" style={{ height: TOP }}>
        <div className="absolute left-[22px] top-[50px] flex items-center gap-2 text-[15px] font-semibold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="size-[24px]" />
          Eutopia Stack
        </div>
        <p className="absolute inset-x-[22px] top-[90px] flex items-center gap-2.5 text-[13px] leading-none">
          <span className="rounded-[5px] bg-[#10b981] px-2 py-[5px] font-bold text-[#09090b]">{script.tag}</span>
          <span className="font-medium text-[#cbd5e1]">{script.name}</span>
          <span className="ml-auto text-[#94a3b8]">Sample data</span>
        </p>
        <p id="head" className="display absolute left-[22px] right-[16px] top-[126px] text-balance text-[29px] leading-[1.12]" />
      </div>
    </div>
  );
}
