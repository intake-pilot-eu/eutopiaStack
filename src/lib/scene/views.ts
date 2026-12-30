/**
 * Where the camera stands for each part of the page. Sections name theirs with `data-view`, and the
 * camera travels from one to the next while the visitor scrolls.
 */
export type View = {
  /** Direction around the city and height above the horizon, in degrees. */
  turn: number;
  rise: number;
  distance: number;
  /** Height of the point the camera looks at. */
  aim: number;
  /** Where the city sits on the screen, as a fraction of its width and height from the middle. */
  x: number;
  y: number;
  /** Distance between the three layers. */
  gap: number;
  /** How far the scene fades into the background, so that text on top of it stays easy to read. */
  dim: number;
};

export type ViewName = "hero" | "layers" | "process" | "faq";

const WIDE: Record<ViewName, View> = {
  hero: { turn: 0, rise: 24, distance: 84, aim: 3, x: 0.2, y: 0, gap: 1.7, dim: 0 },
  layers: { turn: 38, rise: 17, distance: 116, aim: -7, x: -0.245, y: 0.03, gap: 11.5, dim: 0 },
  process: { turn: 150, rise: 54, distance: 98, aim: 0, x: 0.24, y: -0.1, gap: 1.7, dim: 0 },
  faq: { turn: 205, rise: 20, distance: 106, aim: 2, x: -0.255, y: 0, gap: 4.5, dim: 0 },
};

const TALL: Record<ViewName, View> = {
  hero: { turn: 0, rise: 27, distance: 172, aim: 3, x: 0, y: -0.235, gap: 1.7, dim: 0 },
  layers: { turn: 38, rise: 17, distance: 205, aim: -7, x: 0, y: -0.22, gap: 11.5, dim: 0 },
  process: { turn: 150, rise: 56, distance: 170, aim: 0, x: 0, y: -0.24, gap: 1.7, dim: 0.72 },
  faq: { turn: 205, rise: 20, distance: 180, aim: 2, x: 0, y: -0.3, gap: 4.5, dim: 0.78 },
};

/** The first stage of the guided tour starts low in front of the towers and rises to the opening view. */
const OPENING: Partial<View> = { turn: 105, rise: 7, aim: 5, dim: 0.8 };

export type Stop = { name: ViewName; element: HTMLElement };

const KEYS = ["turn", "rise", "distance", "aim", "x", "y", "gap", "dim"] as const;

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
  // On phones the text of this section scrolls over the city, so the city fades as it goes by.
  const layers = wide ? undefined : stops.find(({ name }) => name === "layers")?.element.getBoundingClientRect();
  if (layers) target.dim = Math.max(target.dim, 0.78 * Math.min(1, Math.max(0, -layers.top / (innerHeight * 0.26))));
}

/** The camera move of the first tour stage. `progress` runs from 0 to 1. */
export function openingAt(progress: number, wide: boolean, target: View) {
  const { hero } = wide ? WIDE : TALL;
  const start = { ...hero, ...OPENING, distance: hero.distance * (wide ? 0.55 : 0.86) };
  const t = Math.min(1, progress / 0.93);
  const eased = t * t * (3 - 2 * t);
  for (const key of KEYS) target[key] = start[key] + (hero[key] - start[key]) * eased;
  // The lights come on first.
  target.dim = 0.8 * Math.max(0, 1 - progress / 0.14);
}

/** Behind the entry gate: the whole city in the middle, at rest and a little darker. */
export function gateView(wide: boolean, target: View) {
  const { hero } = wide ? WIDE : TALL;
  Object.assign(target, hero, { distance: hero.distance * 0.82, x: 0, y: 0, dim: 0.35 });
}
