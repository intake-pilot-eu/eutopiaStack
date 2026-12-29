/** Sample apartments of the Topola 9 concept. The numbers match the preview card in the work section. */
export type FlatStatus = "free" | "reserved" | "sold";
export type Flat = { id: string; floor: number; column: number; rooms: number; area: number; status: FlatStatus };

const STATUS: FlatStatus[][] = [
  ["sold", "sold", "free", "free"],
  ["free", "reserved", "free", "sold"],
  ["sold", "free", "sold", "free"],
  ["free", "sold", "free", "reserved"],
];
const AREAS = [48, 63, 74, 39];
const ROOMS = [2, 3, 4, 2];

export const FLATS: Flat[] = STATUS.flatMap((row, r) =>
  row.map((status, column) => ({ id: `${r + 1}0${column + 1}`, floor: r + 1, column, rooms: ROOMS[column], area: AREAS[column], status })),
);

/** The apartment the walk goes through. */
export const SHOW_FLAT = "403";
