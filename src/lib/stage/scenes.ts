/**
 * The scenes of the full-screen stage, in the order in which the page shows them. All but one are
 * photographs with a depth map, so the camera can move inside them. The third is the 3D map of Poland.
 * The quote builder ("dusk") goes back above the clouds of the opening.
 * Sources and licences: public/stage/SOURCES.md.
 */
export type SceneId = "clouds" | "warsaw" | "map" | "finance" | "clinic" | "shop" | "restaurant" | "solar" | "process" | "dusk" | "river";

export const SCENE_IDS: SceneId[] = [
  "clouds",
  "warsaw",
  "map",
  "finance",
  "clinic",
  "shop",
  "restaurant",
  "solar",
  "process",
  "dusk",
  "river",
];

type Vec = [x: number, y: number, z: number];

/** Where a word stands: position in the photograph (0 to 1 from the top left), and depth (0 far, 1 near). */
export type WordPlace = {
  at: [u: number, v: number];
  depth: number;
  /** Letter height as a share of the height of the photograph, at that depth. */
  size: number;
  /** Lean, turn and roll in degrees, to lie on a wall, a road or a roof. */
  turn?: Vec;
  align?: "left" | "center" | "right";
  /** Widest it may get, as a share of the width of the photograph. */
  fit?: number;
};

export type Word = {
  key: string;
  color?: string;
  /** Brighter than the photograph, so that it glows. */
  glow?: number;
  opacity?: number;
  weight?: number;
  /** How far it floats up and down. */
  float?: number;
  delay?: number;
  wide?: WordPlace;
  tall?: WordPlace;
};

export type PhotoScene = {
  /** File name in public/stage. `day` replaces it in the light theme. */
  file: string;
  day?: string;
  aspect: number;
  /** The part of the width that the portrait file shows. */
  crop: [from: number, to: number];
  dayCrop?: [from: number, to: number];
  /** Distance of the closest and the farthest point. The bigger the difference, the more depth. */
  near: number;
  far: number;
  /** Camera path while the visitor scrolls through the scene. */
  from: Vec;
  to: Vec;
  /** Distance of the point the camera keeps looking at. */
  focus: number;
  /** Which part of the photograph to favour when the window shows less of it. -1 to 1. */
  lean?: [x: number, y: number];
  /** Colour of the cloud on the way in and out. */
  mist: string;
  /** Shade behind the text of the page: strength, and "light" for dark text on a bright scene. */
  shade: number;
  bright?: boolean;
  exposure?: number;
  /** Lamps, windows and candles that flicker. */
  flicker?: number;
  words: Word[];
};

export const PHOTOS: Record<Exclude<SceneId, "map">, PhotoScene> = {
  clouds: {
    file: "clouds",
    aspect: 1.7778,
    crop: [0.2975, 0.7025],
    near: 2,
    far: 26,
    from: [0, 0.12, 0.2],
    to: [0, 0, -0.5],
    focus: 14,
    mist: "#d9a57c",
    shade: 0,
    words: [],
  },
  warsaw: {
    file: "warsaw",
    day: "warsaw-day",
    aspect: 1.5,
    crop: [0.2601, 0.7399],
    dayCrop: [0.31, 0.7899],
    near: 3,
    far: 24,
    from: [-0.32, 0.12, 0.1],
    to: [0.3, 0.02, -0.75],
    focus: 7,
    lean: [0, 0.35],
    mist: "#e8b48c",
    shade: 0.8,
    flicker: 0.5,
    words: [
      {
        key: "brand",
        weight: 780,
        float: 0,
        wide: { at: [0.5, 0.265], depth: 0.05, size: 0.128, fit: 0.86 },
        tall: { at: [0.5, 0.2], depth: 0.05, size: 0.062, fit: 0.38 },
      },
    ],
  },
  finance: {
    file: "finance",
    aspect: 1.5059,
    crop: [0.2109, 0.6889],
    near: 3.2,
    far: 15,
    from: [0.42, 0.35, 0.1],
    to: [-0.35, -0.05, -0.85],
    focus: 6,
    mist: "#25344f",
    shade: 0.85,
    flicker: 0.9,
    words: [
      {
        key: "title",
        weight: 760,
        float: 0.012,
        wide: { at: [0.61, 0.2], depth: 0.5, size: 0.14, turn: [0, -16, 0], fit: 0.7 },
        tall: { at: [0.45, 0.2], depth: 0.4, size: 0.075, fit: 0.36 },
      },
      {
        key: "balance",
        color: "#c5f04a",
        glow: 1.5,
        float: 0.01,
        delay: 0.25,
        wide: { at: [0.76, 0.43], depth: 0.8, size: 0.068, turn: [0, -20, 0] },
        tall: { at: [0.52, 0.42], depth: 0.92, size: 0.042 },
      },
      {
        key: "incoming",
        color: "#c5f04a",
        glow: 1.2,
        float: 0.016,
        delay: 0.4,
        wide: { at: [0.81, 0.53], depth: 0.8, size: 0.03, turn: [0, -20, 0] },
      },
      { key: "outgoing", opacity: 0.85, float: 0.016, delay: 0.5, wide: { at: [0.33, 0.42], depth: 0.75, size: 0.026, turn: [0, 18, 0] } },
    ],
  },
  clinic: {
    file: "clinic",
    aspect: 1.4838,
    crop: [0.2573, 0.7425],
    near: 2.4,
    far: 11,
    from: [0.3, 0.05, 0.12],
    to: [-0.12, 0, -0.8],
    focus: 6,
    lean: [0.1, 0],
    mist: "#eef4f6",
    shade: 0.86,
    bright: true,
    words: [
      {
        key: "title",
        color: "#12402f",
        weight: 740,
        wide: { at: [0.7, 0.29], depth: 0.22, size: 0.105, fit: 0.6 },
        tall: { at: [0.5, 0.2], depth: 0.5, size: 0.062, fit: 0.4 },
      },
      {
        key: "slot0",
        color: "#1f5a46",
        float: 0.014,
        delay: 0.25,
        wide: { at: [0.56, 0.47], depth: 0.5, size: 0.04, turn: [0, -8, 0] },
        tall: { at: [0.66, 0.3], depth: 0.5, size: 0.034 },
      },
      {
        key: "slot1",
        color: "#0b7a53",
        weight: 760,
        float: 0.02,
        delay: 0.35,
        wide: { at: [0.7, 0.45], depth: 0.62, size: 0.066, turn: [0, -8, 0] },
        tall: { at: [0.6, 0.37], depth: 0.6, size: 0.05 },
      },
      {
        key: "slot2",
        color: "#1f5a46",
        float: 0.016,
        delay: 0.45,
        wide: { at: [0.88, 0.42], depth: 0.45, size: 0.04, turn: [0, -8, 0] },
        tall: { at: [0.66, 0.46], depth: 0.4, size: 0.034 },
      },
      { key: "booked", color: "#12402f", float: 0.02, delay: 0.6, wide: { at: [0.6, 0.68], depth: 0.62, size: 0.026, turn: [0, -8, 0] } },
    ],
  },
  shop: {
    file: "shop",
    aspect: 1.5,
    crop: [0.18, 0.6599],
    near: 2,
    far: 20,
    from: [0.1, 0.1, 0.12],
    to: [-0.06, 0.03, -0.62],
    focus: 8,
    lean: [-0.1, 0.1],
    mist: "#cf8f6c",
    exposure: 0.82,
    shade: 0.75,
    words: [
      {
        key: "title",
        weight: 780,
        wide: { at: [0.6, 0.21], depth: 0.1, size: 0.15, fit: 0.6 },
        tall: { at: [0.44, 0.2], depth: 0.1, size: 0.075, fit: 0.4 },
      },
      {
        key: "price",
        color: "#ffd2b0",
        glow: 1.4,
        weight: 760,
        delay: 0.3,
        float: 0.012,
        wide: { at: [0.68, 0.45], depth: 0.42, size: 0.095, turn: [0, -14, 0] },
        tall: { at: [0.5, 0.4], depth: 0.42, size: 0.06 },
      },
      { key: "product", delay: 0.4, float: 0.012, wide: { at: [0.7, 0.35], depth: 0.34, size: 0.036, turn: [0, -14, 0] } },
      {
        key: "sizes",
        color: "#ffe9da",
        weight: 700,
        delay: 0.5,
        wide: { at: [0.735, 0.565], depth: 0.5, size: 0.04, turn: [0, -14, 0] },
        tall: { at: [0.46, 0.485], depth: 0.45, size: 0.034 },
      },
    ],
  },
  restaurant: {
    file: "restaurant",
    aspect: 1.5,
    crop: [0.24, 0.7199],
    near: 2.2,
    far: 13,
    from: [-0.3, 0.34, 0.2],
    to: [0.12, 0.02, -0.8],
    focus: 5.5,
    lean: [0, -0.1],
    mist: "#5b2f16",
    shade: 0.72,
    exposure: 1.25,
    flicker: 1,
    words: [
      {
        key: "title",
        color: "#ffe7c4",
        weight: 740,
        wide: { at: [0.5, 0.17], depth: 0.14, size: 0.13, fit: 0.72 },
        tall: { at: [0.48, 0.19], depth: 0.02, size: 0.058, fit: 0.42 },
      },
      {
        key: "dish0",
        color: "#ffdca8",
        glow: 1.2,
        delay: 0.3,
        float: 0.018,
        wide: { at: [0.69, 0.42], depth: 0.42, size: 0.036, turn: [0, -14, 0] },
        tall: { at: [0.5, 0.33], depth: 0.4, size: 0.03, fit: 0.4 },
      },
      {
        key: "dish1",
        color: "#ffdca8",
        glow: 1.2,
        delay: 0.42,
        float: 0.018,
        wide: { at: [0.75, 0.55], depth: 0.6, size: 0.036, turn: [0, -14, 0] },
        tall: { at: [0.46, 0.4], depth: 0.5, size: 0.03, fit: 0.4 },
      },
      {
        key: "dish2",
        color: "#ffdca8",
        glow: 1.2,
        delay: 0.54,
        float: 0.018,
        wide: { at: [0.27, 0.43], depth: 0.42, size: 0.036, turn: [0, 14, 0] },
      },
    ],
  },
  solar: {
    file: "solar",
    aspect: 1.503,
    crop: [0.1205, 0.5995],
    near: 2.4,
    far: 22,
    from: [-0.5, 0.18, 0.1],
    to: [0.45, 0, -0.7],
    focus: 6,
    lean: [0, 0.1],
    mist: "#dce8f5",
    shade: 0.8,
    words: [
      {
        key: "title",
        weight: 780,
        wide: { at: [0.62, 0.3], depth: 0.03, size: 0.16, fit: 0.56 },
        tall: { at: [0.36, 0.2], depth: 0.03, size: 0.066, fit: 0.4 },
      },
      {
        key: "system",
        color: "#ffffff",
        glow: 1.2,
        weight: 760,
        delay: 0.3,
        wide: { at: [0.41, 0.6], depth: 0.72, size: 0.085, turn: [4, -34, -5] },
        tall: { at: [0.36, 0.56], depth: 0.75, size: 0.055, turn: [0, -14, -3] },
      },
      { key: "label", delay: 0.4, wide: { at: [0.4, 0.505], depth: 0.72, size: 0.028, turn: [4, -34, -7] } },
    ],
  },
  process: {
    file: "process",
    aspect: 1.7391,
    crop: [0.2929, 0.7069],
    near: 1.8,
    far: 16,
    from: [0, 0.05, 0.2],
    to: [0, 0, -1.05],
    focus: 14,
    mist: "#7d8ea8",
    shade: 0.95,
    exposure: 0.62,
    words: [
      {
        key: "step3",
        color: "#6ee7b7",
        glow: 1.5,
        weight: 760,
        delay: 0.55,
        wide: { at: [0.55, 0.468], depth: 0.2, size: 0.03 },
        tall: { at: [0.5, 0.39], depth: 0.1, size: 0.025 },
      },
      {
        key: "step2",
        color: "#cfe2ff",
        glow: 1.25,
        weight: 720,
        delay: 0.4,
        wide: { at: [0.63, 0.425], depth: 0.42, size: 0.04, turn: [0, -24, 0] },
        tall: { at: [0.58, 0.345], depth: 0.28, size: 0.029 },
      },
      {
        key: "step1",
        color: "#cfe2ff",
        glow: 1.25,
        weight: 720,
        delay: 0.25,
        wide: { at: [0.725, 0.375], depth: 0.62, size: 0.054, turn: [0, -34, 0] },
        tall: { at: [0.44, 0.295], depth: 0.45, size: 0.034 },
      },
      {
        key: "step0",
        color: "#ffffff",
        glow: 1.25,
        weight: 720,
        delay: 0.1,
        wide: { at: [0.85, 0.3], depth: 0.8, size: 0.074, turn: [0, -42, 0] },
        tall: { at: [0.56, 0.235], depth: 0.62, size: 0.041 },
      },
    ],
  },
  dusk: {
    file: "clouds",
    aspect: 1.7778,
    crop: [0.2975, 0.7025],
    near: 2.5,
    far: 26,
    from: [-0.2, 0.1, 0.1],
    to: [0.2, 0, -0.5],
    focus: 14,
    mist: "#8f86b5",
    shade: 0,
    words: [],
  },
  river: {
    file: "river",
    aspect: 1.3333,
    crop: [0.23, 0.77],
    near: 2.5,
    far: 26,
    from: [-0.3, 0.1, 0.1],
    to: [0.25, 0, -0.6],
    focus: 12,
    lean: [0, 0.05],
    mist: "#f0a79a",
    shade: 0,
    words: [],
  },
};
