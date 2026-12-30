/**
 * The camera flight. Scrolling the page moves it from 0 to 1:
 *   0–25%    arrival, looking up at the needle
 *   25–55%   a 120° orbit around the Palace while the capabilities show
 *   55–80%   the climb over the city for the sprint process
 *   80–100%  a calm, hazy view behind the quote builder and the footer
 * The sections of the page set the pace, so the camera and the text agree on every screen size.
 */
const MARKS = [0, 0.25, 0.55, 0.8, 1] as const;
const ANCHORS = ["top", "capabilities", "process", "quote"] as const;

/** Changes every frame, so it stays outside of React. */
export const flight = {
  /** Where the page is, and where the camera is on its way there. */
  goal: 0,
  progress: 0,
};

/** Place of each section on the page, in pixels. */
let stops: number[] = [];

export function measureFlight() {
  const tops = ANCHORS.map((id) => {
    const element = document.getElementById(id);
    return element ? element.getBoundingClientRect().top + scrollY : 0;
  });
  tops[0] = 0;
  stops = [...tops, Math.max(tops[3] + 1, document.documentElement.scrollHeight - innerHeight)];
}

export function readScroll() {
  if (stops.length === 0) measureFlight();
  const at = Math.max(0, scrollY);
  let i = 0;
  while (i < 3 && at >= stops[i + 1]) i++;
  const part = Math.min(1, (at - stops[i]) / Math.max(1, stops[i + 1] - stops[i]));
  flight.goal = MARKS[i] + part * (MARKS[i + 1] - MARKS[i]);
  return flight.goal;
}

export type View = {
  /** Direction of the camera from the Palace, in degrees. 0 is east, 90 is south. */
  turn: number;
  /** Distance over the ground, and height. One unit is ten metres. */
  away: number;
  height: number;
  /** Height that the camera looks at. */
  aim: number;
  /** Shift of the picture, as a part of the screen. */
  x: number;
  y: number;
  /** Where the haze starts and ends, measured from the Palace. */
  near: number;
  far: number;
};

const KEYS = ["turn", "away", "height", "aim", "x", "y", "near", "far"] as const;
type Row = [number, number, number, number, number, number, number, number];
//                      turn  away  height aim   x     y     near far
const WIDE: Row[] = [
  [17, 28, 1.3, 13.4, 0.2, 0, 4, 120],
  [10, 28, 5, 12, -0.2, 0, 6, 120],
  [-110, 34, 15, 9.6, -0.2, 0, 6, 120],
  [-56, 62, 47, 0, 0.02, 0.12, 10, 120],
  [-22, 100, 17, 9, 0, 0.06, -45, 60],
];
const TALL: Row[] = [
  [17, 38, 1.3, 13, 0, 0.13, 4, 120],
  [10, 44, 6, 11.4, 0, 0.14, 6, 120],
  [-110, 50, 20, 9.6, 0, 0.14, 6, 120],
  [-56, 72, 56, 0, 0, 0.2, 10, 120],
  [-22, 116, 20, 9, 0, 0.1, -45, 60],
];

/** A smooth curve through five values that never overshoots them. */
function through(values: number[], p: number) {
  const slope = (i: number) => (values[i + 1] - values[i]) / (MARKS[i + 1] - MARKS[i]);
  const tangent = (i: number) => {
    if (i === 0 || i === 4) return 0;
    const [a, b] = [slope(i - 1), slope(i)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  let i = 0;
  while (i < 3 && p >= MARKS[i + 1]) i++;
  const length = MARKS[i + 1] - MARKS[i];
  const t = Math.min(1, Math.max(0, (p - MARKS[i]) / length));
  const [t2, t3] = [t * t, t * t * t];
  return (
    (2 * t3 - 3 * t2 + 1) * values[i] +
    (t3 - 2 * t2 + t) * length * tangent(i) +
    (3 * t2 - 2 * t3) * values[i + 1] +
    (t3 - t2) * length * tangent(i + 1)
  );
}

export function viewAt(progress: number, wide: boolean) {
  const rows = wide ? WIDE : TALL;
  return Object.fromEntries(
    KEYS.map((key, i) => [
      key,
      through(
        rows.map((row) => row[i]),
        progress,
      ),
    ]),
  ) as View;
}

/** 0 before `from`, 1 after `to`. */
export function ramp(value: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
