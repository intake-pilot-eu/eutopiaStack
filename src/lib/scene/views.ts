/**
 * Where the camera stands around the 3D map. The visitor first sees the whole country, then the map
 * comes apart into its three layers.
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
  /** How visible the names of the cities are. */
  names: number;
};

const WIDE: [View, View] = [
  { turn: 22, rise: 38, distance: 72, aim: 1, hub: 0.1, x: -0.235, y: 0, gap: 1.1, names: 1 },
  { turn: -24, rise: 19, distance: 98, aim: -8, hub: 0, x: -0.25, y: 0, gap: 11, names: 0 },
];
const TALL: [View, View] = [
  { turn: 14, rise: 42, distance: 126, aim: 1, hub: 0, x: 0, y: -0.24, gap: 1.1, names: 1 },
  { turn: -24, rise: 19, distance: 188, aim: -8, hub: 0, x: 0, y: -0.24, gap: 11, names: 0 },
];
const KEYS = ["turn", "rise", "distance", "aim", "hub", "x", "y", "gap", "names"] as const;

export function mapView(progress: number, wide: boolean, target: View) {
  const [start, end] = wide ? WIDE : TALL;
  const t = Math.min(1, Math.max(0, (progress - 0.3) / 0.45));
  const eased = t * t * (3 - 2 * t);
  for (const key of KEYS) target[key] = start[key] + (end[key] - start[key]) * eased;
}
