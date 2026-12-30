import { box, oval, type Finish, type Kit } from "./kit";

/** Height of the needle: the real building measures 237 metres. */
export const PALACE_HEIGHT = 23.7;
export const CLOCK = { y: 16.1, out: 1.21, radius: 0.74 };

const STONE: Finish = { tone: 1, pane: [0.34, 0.62], lit: 0.42, edge: 1 };
const PLAIN: Finish = { tone: 1, edge: 0.8 };
const TRIM: Finish = { tone: 1, edge: 0.25 };
const QUARTERS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** The parapet of small turrets that crowns every terrace, as on Polish Renaissance town halls. */
function parapet(kit: Kit, x: number, z: number, width: number, depth: number, y: number, size = 0.16) {
  const along = (length: number) => Math.max(2, Math.round(length / (size * 2.6)));
  for (const side of [-1, 1]) {
    const n = along(width);
    for (let i = 0; i <= n; i++) {
      const at = x + (i / n - 0.5) * (width - size);
      kit.block(
        box(at, z + (side * (depth - size)) / 2, size),
        y,
        y + size * 2.1,
        TRIM,
        0,
        box(at, z + (side * (depth - size)) / 2, size * 0.55),
      );
    }
    const m = along(depth);
    for (let i = 1; i < m; i++) {
      const at = z + (i / m - 0.5) * (depth - size);
      kit.block(
        box(x + (side * (width - size)) / 2, at, size),
        y,
        y + size * 2.1,
        TRIM,
        0,
        box(x + (side * (width - size)) / 2, at, size * 0.55),
      );
    }
  }
}

/** A corner turret with a pointed roof. */
function pinnacle(kit: Kit, x: number, z: number, size: number, y: number, height: number) {
  kit.block(box(x, z, size), y, y + height * 0.42, PLAIN);
  kit.block(box(x, z, size * 0.66), y + height * 0.42, y + height * 0.6, TRIM);
  kit.block(box(x, z, size * 0.5), y + height * 0.6, y + height, TRIM, 0, box(x, z, 0.02));
}

/** A terrace of the tower: walls, a cornice that stands out, and the parapet above it. */
function tier(kit: Kit, width: number, depth: number, from: number, to: number, x = 0, z = 0, finish = STONE) {
  kit.block(box(x, z, width, depth), from, to - 0.16, finish, width + from);
  kit.block(box(x, z, width + 0.22, depth + 0.22), to - 0.16, to, PLAIN);
  parapet(kit, x, z, width + 0.18, depth + 0.18, to);
}

/** Ribs that run up the walls, which make the tower look taller than it is. */
function ribs(kit: Kit, width: number, from: number, to: number, count: number) {
  for (let i = 0; i < count; i++) {
    const at = ((i + 0.5) / count - 0.5) * width * 0.78;
    for (const side of [-1, 1]) {
      kit.block(box(at, (side * width) / 2, 0.13, 0.2), from, to, TRIM);
      kit.block(box((side * width) / 2, at, 0.2, 0.13), from, to, TRIM);
    }
  }
}

/** A row of columns along a facade, with steps and a beam on top. */
function colonnade(kit: Kit, x: number, z: number, length: number, height: number, alongX: boolean, small: boolean) {
  const count = Math.round(length / 0.62);
  for (let i = 0; i < count; i++) {
    const at = ((i + 0.5) / count - 0.5) * length;
    kit.block(oval(alongX ? x + at : x, alongX ? z : z + at, 0.26, 0.26, small ? 6 : 10), 0.5, height, { ...TRIM, edge: 2, round: true });
  }
  const beam = (y: number, top: number, more: number) =>
    kit.block(box(x, z, alongX ? length + more : 0.5 + more, alongX ? 0.5 + more : length + more), y, top, PLAIN);
  beam(height, height + 0.24, 0);
  beam(height + 0.24, height + 0.36, 0.24);
  beam(0.25, 0.5, 0.35);
}

/**
 * The Palace of Culture and Science, stepped back tier by tier: a base with four wings and colonnades, the round
 * congress hall in the west, the ribbed shaft, the terrace on the thirtieth floor, the clock tower and the needle.
 */
export function addPalace(kit: Kit, small: boolean) {
  // Steps around the whole building.
  kit.block(box(0, 0, 17.4, 17.4), 0, 0.14, TRIM);
  kit.block(box(0, 0, 16.6, 16.6), 0.14, 0.28, TRIM);

  tier(kit, 11.4, 9.4, 0.28, 2.9);
  tier(kit, 8.2, 8.2, 2.9, 4.4);
  for (const [sx, sz] of QUARTERS) {
    const [x, z] = [sx * 6, sz * 5.7];
    tier(kit, 4, 4, 0.28, 3.7, x, z);
    tier(kit, 2.5, 2.5, 3.7, 4.7, x, z);
    tier(kit, 1.3, 1.3, 4.7, 5.4, x, z, PLAIN);
    for (const [cx, cz] of QUARTERS) pinnacle(kit, x + cx * 1.75, z + cz * 1.75, 0.42, 3.7, 1);
    colonnade(kit, sx * 8.3, z, 3.3, 2.5, false, small);
    colonnade(kit, x, sz * 8, 3.3, 2.5, true, small);
  }
  // Main entrance toward Parade Square.
  colonnade(kit, 6.6, 0, 6.2, 3, false, small);
  // The congress hall.
  kit.block(oval(-9.6, 0, 6.6, 6.6, small ? 20 : 36), 0.28, 2.3, { ...STONE, round: true });
  kit.block(oval(-9.6, 0, 5.4, 5.4, small ? 20 : 36), 2.3, 3, { ...PLAIN, round: true });
  kit.block(oval(-9.6, 0, 5.2, 5.2, small ? 20 : 36), 3, 3.7, { ...PLAIN, round: true }, 0, oval(-9.6, 0, 1.4, 1.4, small ? 20 : 36));

  // The shaft, held by four corner towers.
  tier(kit, 4.3, 4.3, 4.4, 11.4);
  ribs(kit, 4.3, 4.5, 11.2, 6);
  for (const [sx, sz] of QUARTERS) {
    const [x, z] = [sx * 2.2, sz * 2.2];
    kit.block(box(x, z, 1.25), 4.4, 8.9, { ...STONE, pane: [0.3, 0.62] }, sx + sz * 2);
    kit.block(box(x, z, 1.4), 8.9, 9.04, PLAIN);
    kit.block(box(x, z, 0.95), 9.04, 10.1, STONE, 3 + sx);
    pinnacle(kit, x, z, 0.64, 10.1, 1.9);
    pinnacle(kit, sx * 3.75, sz * 3.75, 0.5, 4.4, 1.7);
  }

  // Above the terrace.
  tier(kit, 3.1, 3.1, 11.4, 14.2);
  ribs(kit, 3.1, 11.5, 14, 5);
  for (const [sx, sz] of QUARTERS) {
    pinnacle(kit, sx * 1.88, sz * 1.88, 0.4, 11.4, 1.7);
    pinnacle(kit, sx * 1.36, sz * 1.36, 0.42, 14.2, 2.1);
  }
  // The clock tower.
  tier(kit, 2.3, 2.3, 14.2, 17.3, 0, 0, PLAIN);
  for (const [sx, sz] of QUARTERS) pinnacle(kit, sx * 1.02, sz * 1.02, 0.3, 17.3, 1.3);
  tier(kit, 1.6, 1.6, 17.3, 18.2, 0, 0, { ...STONE, pane: [0.3, 0.8], lit: 0 });
  kit.block(oval(0, 0, 1.3, 1.3, 8), 18.2, 18.9, { ...STONE, pane: [0.26, 0.7], lit: 0 });
  kit.block(oval(0, 0, 1.4, 1.4, 8), 18.9, 19.02, PLAIN);
  kit.block(oval(0, 0, 1, 1, 8), 19.02, 19.9, PLAIN, 0, oval(0, 0, 0.4, 0.4, 8));
  kit.block(oval(0, 0, 0.44, 0.44, 8), 19.9, 20.05, TRIM);
  kit.block(oval(0, 0, 0.3, 0.3, 8), 20.05, PALACE_HEIGHT, { tone: 1, edge: 1 }, 0, oval(0, 0, 0.05, 0.05, 8));
}
