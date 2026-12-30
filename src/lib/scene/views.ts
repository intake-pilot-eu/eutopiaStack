import { CUES } from "@/lib/tour";

/**
 * Where the camera stands for each part of the page. Sections name theirs with `data-view`, and the
 * camera travels from one to the next while the visitor scrolls.
 */
export type View = {
  /** Direction around the map and height above the horizon, in degrees. 0 looks north. */
  turn: number;
  rise: number;
  distance: number;
  /** Height of the point the camera looks at. */
  aim: number;
  /** 0 looks at the middle of the country, 1 at Warsaw. */
  hub: number;
  /** Where that point sits on the screen, as a fraction of its width and height from the middle. */
  x: number;
  y: number;
  /** Distance between the three layers. */
  gap: number;
  /** How far the scene fades into the background, so that text on top of it stays easy to read. */
  dim: number;
  /** How visible the names of the cities are. */
  names: number;
};

export type ViewName = "hero" | "layers" | "work" | "process" | "faq";

const WIDE: Record<ViewName, View> = {
  hero: { turn: 14, rise: 34, distance: 66, aim: 1.5, hub: 0.1, x: 0.215, y: 0.02, gap: 1.1, dim: 0, names: 1 },
  layers: { turn: -24, rise: 19, distance: 98, aim: -8, hub: 0, x: -0.24, y: 0, gap: 11, dim: 0, names: 0 },
  work: { turn: 34, rise: 10, distance: 44, aim: 5, hub: 1, x: 0, y: 0.2, gap: 1.1, dim: 0.45, names: 0 },
  process: { turn: -30, rise: 58, distance: 72, aim: 0, hub: 0, x: 0.26, y: 0, gap: 1.1, dim: 0, names: 0 },
  faq: { turn: 38, rise: 17, distance: 50, aim: 3, hub: 0.85, x: -0.26, y: 0.06, gap: 1.1, dim: 0, names: 0 },
};

const TALL: Record<ViewName, View> = {
  hero: { turn: 10, rise: 40, distance: 122, aim: 1.5, hub: 0, x: 0, y: -0.21, gap: 1.1, dim: 0, names: 1 },
  layers: { turn: -24, rise: 19, distance: 178, aim: -8, hub: 0, x: 0, y: -0.23, gap: 11, dim: 0, names: 0 },
  work: { turn: 34, rise: 13, distance: 84, aim: 5, hub: 1, x: 0, y: 0.08, gap: 1.1, dim: 0.4, names: 0 },
  process: { turn: -30, rise: 58, distance: 130, aim: 0, hub: 0, x: 0, y: -0.22, gap: 1.1, dim: 0.72, names: 0 },
  faq: { turn: 38, rise: 20, distance: 100, aim: 3, hub: 0.8, x: 0, y: -0.28, gap: 1.1, dim: 0.72, names: 0 },
};

/** The first stage of the guided tour starts low between Warsaw's towers and rises to the opening view. */
const OPENING: Partial<View> = { turn: 118, rise: 11, aim: 4.2, hub: 1, names: 0 };

export type Stop = { name: ViewName; element: HTMLElement };

const KEYS = ["turn", "rise", "distance", "aim", "hub", "x", "y", "gap", "dim", "names"] as const;

/**
 * Writes the view for the current scroll position into `target`. A section keeps its view while it
 * covers the middle of the screen, and the camera moves while one section leaves and the next arrives.
 */
export function viewAt(stops: Stop[], wide: boolean, target: View) {
  const views = wide ? WIDE : TALL;
  const middle = innerHeight / 2;
  let from = stops[0].name;
  let to = from;
  let mix = 0;
  let left = -Infinity;
  for (const { name, element } of stops) {
    const box = element.getBoundingClientRect();
    const centre = box.top + box.height / 2;
    const start = Math.min(box.top + middle, centre);
    const end = Math.max(box.bottom - middle, centre);
    if (start > middle) {
      to = name;
      mix = left === -Infinity ? 0 : (middle - left) / (start - left);
      break;
    }
    from = to = name;
    left = end;
    if (end >= middle) break;
  }
  const t = Math.min(1, Math.max(0, mix));
  const eased = t * t * t * (t * (t * 6 - 15) + 10);
  for (const key of KEYS) target[key] = views[from][key] + (views[to][key] - views[from][key]) * eased;
}

/** The camera move of the first tour stage, `seconds` after the start. */
export function openingAt(seconds: number, wide: boolean, target: View) {
  const hero = (wide ? WIDE : TALL).hero;
  const start = { ...hero, ...OPENING, distance: hero.distance * 0.45 };
  const t = Math.min(1, seconds / (CUES[1] - 0.4));
  const eased = t * t * (3 - 2 * t);
  for (const key of KEYS) target[key] = start[key] + (hero[key] - start[key]) * eased;
}

/** Behind the entry gate: the whole map in the middle, at rest. */
export function gateView(wide: boolean, target: View) {
  const { hero } = wide ? WIDE : TALL;
  Object.assign(target, hero, { distance: hero.distance * 0.78, hub: 0, x: 0, y: 0, names: 0 });
}
