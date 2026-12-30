"use client";

import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowRight, LockOpen, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createBriefingAudio, type BriefingAudio } from "@/lib/briefing-audio";
import { CUES, VOICE_CUES, leaveGate, setTour, startTour, tourClock, useTour, voiceFile } from "@/lib/tour";
import { useLanguage } from "@/providers/LanguageProvider";
import { EntryGate } from "./EntryGate";

/** Sections of each stage. The third one visits three projects. */
const SECTIONS = [["top"], ["capabilities"], ["work", "clinic", "shop"], ["quote"]];
const HEADER = 72;
const TOAST_MS = 3800;
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
const BAR_COUNT = 14;

/** What a stage points at, and how far along that is, from 0 to 1. */
function stageStep(stage: number, progress: number) {
  if (stage === 2) {
    const step = Math.min(2, Math.floor(progress * 3));
    return { step, within: progress * 3 - step };
  }
  // The map comes apart first, then its three layers light up one after the other.
  if (stage === 1 && progress >= 0.28) return { step: Math.min(2, Math.floor(((progress - 0.28) / 0.72) * 3)), within: progress };
  return { step: -1, within: progress };
}

/** Moves the page to a section at once. The stage behind it flies there. */
function goTo(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  scrollTo({ top: id === "top" ? 0 : section.getBoundingClientRect().top + scrollY - (id === "quote" ? HEADER : 0), behavior: "instant" });
  if (id === "quote") section.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 500, fill: "backwards" });
}

/**
 * The guided tour. It moves the page through four stages, shows captions, plays the sound and then hands the page
 * over. Wheel, touch and keyboard scrolling rest while it runs. "Skip tour" and Escape end it at any time.
 */
export function GuidedTourController() {
  const { t, lang } = useLanguage();
  const { status, stage, run } = useTour();
  const [muted, setMuted] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const audio = useRef<BriefingAudio | null>(null);
  const bars = useRef<HTMLSpanElement>(null);
  const progressBar = useRef<HTMLSpanElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const running = status === "running";
  const copy = t.tour;

  const start = useCallback(() => {
    leaveGate();
    audio.current?.close();
    audio.current = createBriefingAudio(voiceFile(lang), muted);
    tourClock.seconds = 0;
    tourClock.progress = 0;
    setUnlocked(false);
    startTour();
  }, [lang, muted]);

  const finish = useCallback((completed: boolean) => {
    if (completed) audio.current?.chime();
    audio.current?.close(completed ? 2200 : 0);
    audio.current = null;
    setTour({ status: "free", stage: -1, step: -1 });
    setUnlocked(true);
  }, []);

  // The replay button lives in the navbar.
  useEffect(() => {
    addEventListener("eutopia:replay", start);
    return () => removeEventListener("eutopia:replay", start);
  }, [start]);

  // Only the panel in front can be reached by keyboard and screen reader.
  useEffect(() => {
    const page = document.querySelectorAll<HTMLElement>("header, main, footer");
    page.forEach((element) => (element.inert = status !== "free"));
  }, [status]);

  useEffect(() => {
    if (!unlocked) return;
    const timer = setTimeout(() => setUnlocked(false), TOAST_MS);
    return () => clearTimeout(timer);
  }, [unlocked]);

  useEffect(() => {
    if (!running) return;
    skipButton.current?.focus({ preventScroll: true });
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    let current = -1;
    let place = "";

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const sound = audio.current;
      const voice = sound?.voiceTime();
      const elapsed = Math.min(0.5, (now - last) / 1000);
      last = now;

      // The recording sets the pace. Without one, or until it starts, the tour keeps its own time.
      let cues: readonly number[] = CUES;
      const end = CUES[CUES.length - 1];
      if (voice) {
        cues = VOICE_CUES[lang] ?? (voice.length ? CUES.map((cue) => (cue / end) * voice.length) : CUES);
        tourClock.seconds = voice.seconds;
      } else tourClock.seconds += elapsed;
      const time = tourClock.seconds;
      const length = cues[cues.length - 1];
      if (time >= length || voice?.ended) return finish(true);

      const index = Math.max(
        0,
        cues.findLastIndex((cue) => time >= cue),
      );
      if (index !== current) {
        current = index;
        sound?.cue(current);
      }
      const { step, within } = stageStep(current, (time - cues[current]) / (cues[current + 1] - cues[current]));
      tourClock.progress = still ? 0.5 : within;
      setTour({ stage: current, step });
      const next = SECTIONS[current][current === 2 ? step : 0];
      if (next !== place) goTo((place = next));

      if (progressBar.current) progressBar.current.style.transform = `scaleX(${time / length})`;
      const levels = sound?.levels();
      if (levels) {
        Array.from(bars.current?.children ?? []).forEach((bar, i) => {
          (bar as HTMLElement).style.transform = `scaleY(${0.12 + levels[i] * 0.88})`;
        });
      }
    };
    frame = requestAnimationFrame(tick);
    document.documentElement.dataset.touring = "";

    const hold = (event: Event) => event.preventDefault();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish(false);
      else if (SCROLL_KEYS.includes(event.key) && !(event.key === " " && event.target instanceof HTMLButtonElement)) event.preventDefault();
    };
    const onVisibility = () => audio.current?.hold(document.hidden);
    addEventListener("wheel", hold, { passive: false });
    addEventListener("touchmove", hold, { passive: false });
    addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      delete document.documentElement.dataset.touring;
      removeEventListener("wheel", hold);
      removeEventListener("touchmove", hold);
      removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      document.getElementById("content")?.focus({ preventScroll: true });
    };
  }, [running, run, lang, finish]);

  useEffect(() => () => audio.current?.close(), []);

  const line = copy.lines[Math.max(0, stage)];
  const mute = () => {
    audio.current?.setMuted(!muted);
    setMuted(!muted);
  };

  return (
    <>
      <EntryGate onStart={start} />
      <AnimatePresence>
        {running && (
          <m.aside
            key="hud"
            aria-label={copy.label}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            data-theme={stage === 0 || stage === 2 ? "dark" : undefined}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex bg-linear-to-t from-bg/95 from-55% to-transparent pt-16! text-ink flex-col items-center gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:p-6 xl:pr-[25rem] 2xl:pr-6"
          >
            <p
              key={stage}
              role="status"
              className="caption max-w-[62ch] px-3 text-center text-[0.9375rem] font-medium leading-snug md:text-lg md:leading-snug"
            >
              {line}
            </p>
            <div
              data-tour-controls=""
              className="glass-solid pointer-events-auto relative flex w-full items-center gap-2 overflow-hidden rounded-full p-1.5 pl-4 sm:w-auto md:self-end xl:absolute xl:bottom-6 xl:right-6"
            >
              <span ref={bars} aria-hidden="true" className="flex h-6 min-w-0 grow items-center gap-[3px] overflow-hidden sm:grow-0">
                {Array.from({ length: BAR_COUNT }, (_, i) => (
                  <span key={i} className="h-full w-[3px] scale-y-[0.12] rounded-full bg-ok" />
                ))}
              </span>
              <button
                type="button"
                onClick={mute}
                aria-label={muted ? copy.unmute : copy.mute}
                title={muted ? copy.unmute : copy.mute}
                className="ml-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-raised"
              >
                {muted ? <VolumeX className="size-5" aria-hidden="true" /> : <Volume2 className="size-5" aria-hidden="true" />}
              </button>
              <button
                ref={skipButton}
                type="button"
                onClick={() => finish(false)}
                className="flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-left text-sm font-semibold leading-tight text-bg hover:bg-accent hover:text-on-accent"
              >
                {copy.skip}
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </button>
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-line">
                <span ref={progressBar} className="block size-full origin-left scale-x-0 bg-accent" />
              </span>
            </div>
          </m.aside>
        )}
      </AnimatePresence>
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-5">
        <AnimatePresence>
          {unlocked && (
            <m.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="glass-solid flex items-center gap-3 rounded-full px-5 py-3 font-semibold"
            >
              <LockOpen className="size-5 shrink-0 text-ok" aria-hidden="true" />
              {copy.unlocked}
            </m.p>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/** Asks the controller for another run. */
export const replayTour = () => dispatchEvent(new Event("eutopia:replay"));
