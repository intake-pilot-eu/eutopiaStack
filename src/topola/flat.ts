/**
 * Apartment 403 as plain data: every wall and piece of furniture is a box.
 * The scene draws these boxes, and scripts/bake-light.ts works out how light falls on them,
 * so run `npm run bake` after changing anything here.
 *
 * Metres. x runs left to right seen from the street, y is up, z is 0 at the window wall and falls to -6.2 at the back.
 */

export type Vec3 = [number, number, number];
export type Surface =
  | "oakFloor" | "plaster" | "ceiling" | "brick" | "oak" | "stone" | "metal" | "sofa" | "cushionYellow" | "cushionBrick"
  | "rug" | "door" | "linen" | "paper" | "artSky" | "artBrick" | "artTree" | "glow" | "bookNavy" | "bookBrick" | "bookCream";

export type Box = {
  min: Vec3;
  max: Vec3;
  surface: Surface;
  /** Corner radius for soft furniture. */
  round?: number;
  /** Room shell: only these faces are drawn, for example "+x". */
  only?: Face;
};
export type Face = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";
export const FACES: Face[] = ["+x", "-x", "+y", "-y", "+z", "-z"];

export const ROOM = { width: 7, height: 2.75, depth: 6.2 };
/** The glazed opening to the balcony. */
export const OPENING = { x0: 1.2, x1: 5.8, height: 2.5 };

/** Average colour of each surface, used for light bouncing between them. */
export const TINT: Record<Surface, Vec3> = {
  oakFloor: [0.5, 0.34, 0.2], plaster: [0.84, 0.81, 0.75], ceiling: [0.88, 0.87, 0.84], brick: [0.42, 0.17, 0.11],
  oak: [0.46, 0.28, 0.15], stone: [0.74, 0.72, 0.68], metal: [0.06, 0.07, 0.08], sofa: [0.12, 0.22, 0.16],
  cushionYellow: [0.86, 0.62, 0.16], cushionBrick: [0.55, 0.2, 0.12], rug: [0.74, 0.67, 0.55], door: [0.06, 0.12, 0.15],
  linen: [0.82, 0.77, 0.68], paper: [0.85, 0.83, 0.78], artSky: [0.5, 0.65, 0.72], artBrick: [0.6, 0.25, 0.17],
  artTree: [0.2, 0.34, 0.24], glow: [1, 0.8, 0.5], bookNavy: [0.08, 0.15, 0.2], bookBrick: [0.5, 0.19, 0.12],
  bookCream: [0.8, 0.72, 0.58],
};

const box = (min: Vec3, max: Vec3, surface: Surface, extra: Partial<Box> = {}): Box => ({ min, max, surface, ...extra });

function chair(x: number, z: number, back: 1 | -1): Box[] {
  const legs = [-0.19, 0.19].flatMap((dx) =>
    [-0.19, 0.19].map((dz) => box([x + dx - 0.015, 0, z + dz - 0.015], [x + dx + 0.015, 0.44, z + dz + 0.015], "metal")),
  );
  const zBack = z + back * 0.2;
  return [
    ...legs,
    box([x - 0.22, 0.44, z - 0.22], [x + 0.22, 0.48, z + 0.22], "oak", { round: 0.018 }),
    box([x - 0.22, 0.62, zBack - 0.015], [x + 0.22, 0.86, zBack + 0.015], "oak", { round: 0.014 }),
    box([x - 0.2, 0.44, zBack - 0.012], [x - 0.176, 0.7, zBack + 0.012], "metal"),
    box([x + 0.176, 0.44, zBack - 0.012], [x + 0.2, 0.7, zBack + 0.012], "metal"),
  ];
}

function books(x0: number, y: number, z: number, widths: number[]): Box[] {
  const covers: Surface[] = ["bookNavy", "bookCream", "bookBrick", "paper"];
  let at = z;
  return widths.map((width, i) => {
    const book = box([x0, y, at], [x0 + 0.17, y + 0.2 + ((i * 7) % 5) * 0.014, at + width - 0.003], covers[(i * 3 + widths.length) % 4]);
    at += width;
    return book;
  });
}

const { width: W, height: H, depth: D } = ROOM;
const shell: Box[] = [
  box([0, -0.2, -D], [W, 0, 0], "oakFloor", { only: "+y" }),
  box([0, H, -D], [W, H + 0.2, 0], "ceiling", { only: "-y" }),
  box([-0.2, 0, -D], [0, H, 0], "plaster", { only: "+x" }),
  box([W, 0, -D], [W + 0.2, H, 0], "brick", { only: "-x" }),
  box([0, 0, -D - 0.2], [W, H, -D], "plaster", { only: "+z" }),
  box([0, 0, 0], [OPENING.x0, H, 0.2], "plaster", { only: "-z" }),
  box([OPENING.x1, 0, 0], [W, H, 0.2], "plaster", { only: "-z" }),
  box([OPENING.x0, OPENING.height, 0], [OPENING.x1, H, 0.2], "plaster", { only: "-z" }),
];

const kitchen: Box[] = [
  // Plinth, four cabinet doors with shadow gaps, worktop, splashback.
  box([2.2, 0, -6.2], [6.3, 0.1, -5.68], "metal"),
  ...[0, 1, 2, 3, 4].map((i) => box([2.2 + i * 0.82, 0.1, -6.2], [2.2 + i * 0.82 + 0.812, 0.88, -5.62], "oak", { round: 0.004 })),
  box([2.18, 0.89, -6.2], [6.3, 0.93, -5.6], "stone"),
  box([2.2, 0.93, -6.2], [6.3, 1.5, -6.18], "stone"),
  // Open shelf on the left, closed cabinets on the right, tall unit in the corner.
  box([2.2, 1.5, -6.2], [4.2, 1.54, -5.92], "oak"),
  ...[0, 1, 2].map((i) => box([4.24 + i * 0.69, 1.5, -6.2], [4.24 + i * 0.69 + 0.682, 2.32, -5.84], "oak", { round: 0.004 })),
  box([6.32, 0, -6.2], [7, 2.32, -5.6], "oak", { round: 0.004 }),
  // Tap, hob, boards and jars.
  box([4.9, 0.93, -6.02], [5.6, 0.94, -5.7], "metal"),
  box([3.18, 0.93, -6.08], [3.21, 1.2, -6.05], "metal"),
  box([3.18, 1.18, -6.08], [3.21, 1.2, -5.88], "metal"),
  box([2.34, 0.93, -6.16], [2.66, 1.34, -6.13], "oak", { round: 0.012 }),
  box([2.5, 0.93, -6.12], [2.74, 1.2, -6.09], "bookCream", { round: 0.01 }),
  box([2.3, 1.54, -6.12], [2.42, 1.72, -6], "paper", { round: 0.02 }),
  box([2.46, 1.54, -6.12], [2.56, 1.68, -6.02], "bookBrick", { round: 0.02 }),
  box([2.62, 1.54, -6.12], [2.72, 1.66, -6.02], "paper", { round: 0.02 }),
  box([3.3, 1.54, -6.14], [3.62, 1.58, -5.96], "bookNavy"),
  box([3.32, 1.58, -6.13], [3.58, 1.61, -5.97], "bookCream"),
];

const living: Box[] = [
  box([0.75, 0, -4], [3.35, 0.016, -0.9], "rug", { round: 0.006 }),
  // Sofa along the left wall.
  box([0.12, 0.1, -3.75], [1.08, 0.3, -1.15], "sofa", { round: 0.04 }),
  box([0.1, 0.12, -3.78], [0.36, 0.78, -1.12], "sofa", { round: 0.07 }),
  box([0.12, 0.12, -1.3], [1.08, 0.58, -1.1], "sofa", { round: 0.06 }),
  box([0.12, 0.12, -3.8], [1.08, 0.58, -3.6], "sofa", { round: 0.06 }),
  box([0.34, 0.29, -2.44], [1.1, 0.46, -1.31], "sofa", { round: 0.05 }),
  box([0.34, 0.29, -3.59], [1.1, 0.46, -2.46], "sofa", { round: 0.05 }),
  box([0.34, 0.44, -1.86], [0.52, 0.86, -1.36], "cushionYellow", { round: 0.07 }),
  box([0.34, 0.44, -2.38], [0.5, 0.82, -1.92], "linen", { round: 0.07 }),
  box([0.34, 0.44, -3.54], [0.52, 0.86, -3.04], "cushionBrick", { round: 0.07 }),
  // Coffee table with a tray and two books.
  box([1.85, 0.3, -3.05], [2.6, 0.35, -1.85], "oak", { round: 0.015 }),
  box([1.93, 0, -2.97], [1.98, 0.3, -1.93], "metal"),
  box([2.47, 0, -2.97], [2.52, 0.3, -1.93], "metal"),
  box([2.0, 0.35, -2.9], [2.3, 0.385, -2.5], "bookNavy"),
  box([2.03, 0.385, -2.86], [2.27, 0.41, -2.54], "bookCream"),
  // Frames above the sofa.
  box([0, 1.2, -2.42], [0.03, 2.1, -1.72], "metal"),
  box([0.028, 1.23, -2.39], [0.034, 2.07, -1.75], "artTree"),
  box([0, 1.2, -3.22], [0.03, 2.1, -2.52], "metal"),
  box([0.028, 1.23, -3.19], [0.034, 2.07, -2.55], "artBrick"),
  // Door to the hall, in the back wall.
  box([0.55, 0, -6.2], [1.55, 2.12, -6.16], "oak"),
  box([0.62, 0, -6.17], [1.48, 2.05, -6.13], "door"),
  box([1.36, 1, -6.13], [1.42, 1.03, -6.08], "metal"),
  // Curtains, folded back on both sides of the opening.
  ...Array.from({ length: 7 }, (_, i) => box([0.62 + i * 0.09, 0.02, -0.2 - (i % 2) * 0.045], [0.72 + i * 0.09, 2.66, -0.1 - (i % 2) * 0.045], "linen", { round: 0.03 })),
  ...Array.from({ length: 7 }, (_, i) => box([5.74 + i * 0.09, 0.02, -0.2 - (i % 2) * 0.045], [5.84 + i * 0.09, 2.66, -0.1 - (i % 2) * 0.045], "linen", { round: 0.03 })),
];

const dining: Box[] = [
  box([4.35, 0.71, -4.4], [6.25, 0.75, -3.45], "oak", { round: 0.014 }),
  box([4.5, 0, -4.3], [4.56, 0.71, -3.55], "metal"),
  box([6.04, 0, -4.3], [6.1, 0.71, -3.55], "metal"),
  ...chair(4.88, -3.3, 1),
  ...chair(5.72, -3.3, 1),
  ...chair(4.88, -4.55, -1),
  ...chair(5.72, -4.55, -1),
  // Sideboard on the brick wall with a lamp and books.
  box([6.52, 0.16, -2.75], [7, 0.66, -0.95], "oak", { round: 0.012 }),
  box([6.6, 0, -2.6], [6.64, 0.16, -1.1], "metal"),
  box([6.9, 0, -2.6], [6.94, 0.16, -1.1], "metal"),
  ...books(6.74, 0.66, -2.3, [0.04, 0.03, 0.05, 0.035, 0.03, 0.045, 0.03, 0.05, 0.04]),
  box([6.97, 1.15, -2.45], [7, 2.05, -1.2], "metal"),
  box([6.964, 1.18, -2.42], [6.97, 2.02, -1.23], "artSky"),
];

export const BOXES: Box[] = [...shell, ...kitchen, ...living, ...dining];

/** Lamps as seen by the light bake. `at` is the middle of the shade, `size` its radius. */
export const LAMPS: { at: Vec3; size: number; power: number }[] = [
  { at: [5.3, 1.72, -3.92], size: 0.12, power: 2.6 },
  { at: [0.5, 1.6, -4.25], size: 0.16, power: 2.4 },
  { at: [6.74, 1.02, -1.25], size: 0.1, power: 1.1 },
  // The strip under the kitchen shelf and cabinets.
  ...[2.5, 3.1, 3.7, 4.4, 5.1, 5.8].map((x) => ({ at: [x, 1.47, -5.98] as Vec3, size: 0.03, power: 0.42 })),
];

/* Lightmap layout. Each visible face of each box gets a rectangle in one shared texture. */

export const ATLAS = 1024;
const DENSITY = 26; // texels per metre
const PAD = 2;

export type Patch = { box: number; face: Face; x: number; y: number; w: number; h: number };

/** Axis the face looks along, and the two axes that span it. */
export function faceAxes(face: Face): { n: 0 | 1 | 2; u: 0 | 1 | 2; v: 0 | 1 | 2; sign: 1 | -1 } {
  const n = "xyz".indexOf(face[1]) as 0 | 1 | 2;
  return { n, u: n === 0 ? 2 : 0, v: n === 1 ? 2 : 1, sign: face[0] === "+" ? 1 : -1 };
}

export function layoutPatches(boxes: Box[]): Patch[] {
  const patches: Patch[] = [];
  boxes.forEach((item, index) => {
    for (const face of FACES) {
      if (item.only && item.only !== face) continue;
      const { u, v } = faceAxes(face);
      const size = (axis: 0 | 1 | 2) => Math.max(3, Math.round((item.max[axis] - item.min[axis]) * DENSITY));
      patches.push({ box: index, face, x: 0, y: 0, w: size(u), h: size(v) });
    }
  });
  const order = [...patches].sort((a, b) => b.h - a.h || b.w - a.w || a.box - b.box);
  let x = PAD;
  let y = PAD;
  let row = 0;
  for (const patch of order) {
    if (x + patch.w + PAD > ATLAS) {
      x = PAD;
      y += row + PAD * 2;
      row = 0;
    }
    patch.x = x;
    patch.y = y;
    x += patch.w + PAD * 2;
    row = Math.max(row, patch.h);
  }
  if (y + row > ATLAS) throw new Error("Lightmap is full. Lower DENSITY in flat.ts.");
  return patches;
}
