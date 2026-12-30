import { useSyncExternalStore } from "react";
import type { Lang } from "./translations";

/** Where the visitor is: at the entry gate, in the guided tour, or free to look around. */
export type TourState = {
  status: "gate" | "running" | "free";
  /** 0 to 3 while the tour runs: Warsaw, capabilities, projects, quote builder. */
  stage: number;
  /** The card or project in the spotlight during a stage, or -1. */
  step: number;
  /** Counts the tours of this visit, so that headings can play again. */
  run: number;
};

/** Start of each stage and the end of the tour, in seconds. */
export const CUES = [0, 6, 12, 19, 24] as const;

/**
 * Cues that fit a recording, for languages where the pace differs from CUES. The last number is the end.
 * Without an entry, the cues stretch evenly to the length of the recording.
 */
export const VOICE_CUES: Partial<Record<Lang, readonly number[]>> = {
  en: [0, 13.02, 21.33, 28.15, 34.36],
  pl: [0, 12.98, 21.91, 27.81, 33.84],
  fr: [0, 13.3, 21.28, 26.94, 33.75],
  de: [0, 14.11, 21.41, 26.99, 33.77],
};

/** Languages with a recording in public/audio. next.config.ts looks for the files at build time. */
const RECORDED = (process.env.VOICE_LANGS ?? "").split(",");
export const voiceFile = (lang: Lang) => (RECORDED.includes(lang) ? `/audio/briefing-${lang}.mp3` : null);

const SEEN_KEY = "eutopia_tour_seen";
const FREE: TourState = { status: "free", stage: -1, step: -1, run: 0 };

let state = FREE;
const listeners = new Set<() => void>();

export const getTour = () => state;

export function setTour(change: Partial<TourState>) {
  if (Object.entries(change).every(([key, value]) => state[key as keyof TourState] === value)) return;
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

/** Time of the running tour, and how far its current scene is, from 0 to 1. Both change every frame, so they stay outside the state. */
export const tourClock = { seconds: 0, progress: 0 };

export function useTour() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getTour,
    () => FREE,
  );
}

export function startTour() {
  setTour({ status: "running", stage: 0, step: -1, run: state.run + 1 });
}

/** Opens the page for free scrolling and remembers that this visitor has seen the gate. */
export function leaveGate() {
  delete document.documentElement.dataset.gate;
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Storage can be blocked. The gate then shows again on the next visit.
  }
}
