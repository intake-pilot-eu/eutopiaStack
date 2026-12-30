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

export type ViewName = "hero" | "layers" | "work" | "process" | "faq";

const WIDE: Record<ViewName, View> = {
  hero: { turn: 0, rise: 24, distance: 84, aim: 3, x: 0.2, y: 0, gap: 1.7, dim: 0 },
  layers: { turn: 38, rise: 17, distance: 116, aim: -7, x: -0.245, y: 0.03, gap: 11.5, dim: 0 },
  work: { turn: 96, rise: 9, distance: 60, aim: 7, x: 0, y: 0.2, gap: 1.7, dim: 0.3 },
  process: { turn: 150, rise: 54, distance: 98, aim: 0, x: 0.24, y: -0.1, gap: 1.7, dim: 0 },
  faq: { turn: 205, rise: 20, distance: 106, aim: 2, x: -0.255, y: 0, gap: 4.5, dim: 0 },
};

const TALL: Record<ViewName, View> = {
  hero: { turn: 0, rise: 27, distance: 172, aim: 3, x: 0, y: -0.235, gap: 1.7, dim: 0 },
  layers: { turn: 38, rise: 17, distance: 205, aim: -7, x: 0, y: -0.22, gap: 11.5, dim: 0 },
  work: { turn: 96, rise: 12, distance: 120, aim: 7, x: 0, y: 0.08, gap: 1.7, dim: 0.4 },
  process: { turn: 150, rise: 56, distance: 170, aim: 0, x: 0, y: -0.24, gap: 1.7, dim: 0.72 },
  faq: { turn: 205, rise: 20, distance: 180, aim: 2, x: 0, y: -0.3, gap: 4.5, dim: 0.78 },
};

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
}
