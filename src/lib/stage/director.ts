import { SCENE_IDS, type SceneId } from "./scenes";
import { getTour, tourClock } from "@/lib/tour";

/**
 * Decides which scenes are on the stage. Scrolling moves through them like through a film. A jump,
 * from a link or in the guided tour, flies straight to its scene instead of racing through all others.
 */
export type Stop = {
  id: SceneId;
  element: HTMLElement;
  /** The text of the scene. It stays in place while the page scrolls. */
  panel: HTMLElement | null;
};

export type Cue = {
  from: number;
  to: number;
  blend: number;
  /** Position in each scene, from 0 to 1. */
  progress: number[];
};

const index = (id: SceneId) => SCENE_IDS.indexOf(id);
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => t * t * (3 - 2 * t);

/** Share of the window height over which one scene turns into the next. */
const PASSAGE = 0.72;
const FIRST_FLIGHT = 3.4; // seconds from the clouds down to Warsaw
const FLIGHT = 1.5;

const TOUR_STOPS: SceneId[][] = [["warsaw"], ["map"], ["finance", "clinic", "shop"], ["dusk"]];

export function createDirector() {
  let flight: { from: number; to: number; t: number; seconds: number } | null = null;
  let position = index("clouds");
  const progress: number[] = SCENE_IDS.map(() => 0);

  const fly = (to: number, seconds: number) => {
    flight = { from: Math.round(position), to, t: 0, seconds };
  };

  return {
    update(stops: Stop[], delta: number): Cue {
      const tour = getTour();
      const height = innerHeight;

      // Where the page is.
      let scrolled = index(stops[0].id);
      stops.forEach(({ id, element, panel }, i) => {
        const box = element.getBoundingClientRect();
        const passage = height * PASSAGE;
        const next = stops[i + 1]?.element.getBoundingClientRect().top ?? Infinity;
        const here = index(id);
        if (box.top <= height * (panel ? 0 : 0.35)) scrolled = here;
        const start = panel ? 0 : height * 0.35;
        const enter = clamp((start + passage - box.top) / passage);
        if (enter > 0 && enter < 1 && box.top > start) scrolled = Math.max(scrolled, here - 1 + enter);
        progress[here] = clamp((passage - box.top) / Math.max(1, next === Infinity ? box.height : next - box.top));
      });

      let goal = scrolled;
      if (tour.status === "gate") goal = index("clouds");
      if (tour.status === "running") {
        const group = TOUR_STOPS[Math.max(0, tour.stage)];
        const step = Math.max(0, Math.min(group.length - 1, tour.stage === 2 ? tour.step : 0));
        goal = index(group[step]);
        progress[goal] = tourClock.progress;
      }

      const first = position < index("warsaw") && goal >= index("warsaw");
      if (flight && flight.t < 0.3 && Math.abs(goal - flight.to) > 1.2) {
        // The visitor changed their mind before the next scene came into view. Later than that, the flight ends first.
        const to = Math.round(goal);
        if (to === flight.from) flight = null;
        else flight.to = to;
      }
      if (!flight) {
        const jump = Math.abs(goal - position) > 1.25 || (tour.status === "running" && Math.abs(goal - position) > 0.02);
        if (first) fly(Math.round(goal), FIRST_FLIGHT);
        else if (jump) fly(Math.round(goal), FLIGHT);
      }
      if (flight) {
        flight.t = Math.min(1, flight.t + delta / flight.seconds);
        const cue = { from: flight.from, to: flight.to, blend: ease(flight.t), progress };
        if (flight.t >= 1) {
          position = flight.to;
          flight = null;
        }
        return cue;
      }
      position += (goal - position) * (1 - Math.exp(-delta * 7));
      if (Math.abs(goal - position) < 0.0015) position = goal;
      const from = Math.min(SCENE_IDS.length - 1, Math.floor(position));
      const blend = position - from;
      return { from, to: Math.min(SCENE_IDS.length - 1, from + 1), blend, progress };
    },
  };
}

/** How much of a scene shows, from 0 to 1. */
export function presence(cue: Cue, scene: number) {
  if (cue.from === cue.to) return cue.from === scene ? 1 : 0;
  if (cue.from === scene) return clamp(1 - cue.blend * 2.9);
  if (cue.to === scene) return clamp((cue.blend - 0.62) / 0.36);
  return 0;
}
