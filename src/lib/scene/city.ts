import { box, oval, type Corner, type Finish, type Kit, type Section } from "./kit";

/** Streets run every 12 units, starting beside Parade Square. The ground shader uses the same numbers. */
export const STREETS = { x: 17, z: 18, pitch: 12 };

const glass = (lit: number, edge = 0.5, pane: [number, number] = [0.3, 0.4]): Finish => ({ tone: 2, pane, lit, edge });
const MAST: Finish = { tone: 2, edge: 0.6 };

export function randomizer(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Floor plans at even steps between two heights. */
function sections(from: number, to: number, steps: number, plan: (t: number) => Corner[]): Section[] {
  return Array.from({ length: steps + 1 }, (_, i) => ({ y: from + ((to - from) * i) / steps, plan: plan(i / steps) }));
}

/** Varso Tower: a slim shaft whose top steps back toward the mast, 310 metres in all. */
function varso(kit: Kit, x: number, z: number) {
  kit.block(box(x, z, 7.4, 5), 0, 2.4, glass(0.4), 1);
  kit.block(box(x, z, 4.2, 4), 2.4, 18.6, glass(0.46), 2);
  kit.block(box(x - 0.45, z, 3.3, 4), 18.6, 20.8, glass(0.4), 3);
  kit.block(box(x - 0.9, z, 2.4, 4), 20.8, 23, glass(0.3), 4);
  kit.block(box(x - 1.7, z, 0.5, 0.5), 23, 25.4, MAST);
  kit.block(box(x - 1.7, z, 0.26, 0.26), 25.4, 31, MAST, 0, box(x - 1.7, z, 0.06, 0.06));
}

/** Warsaw Spire: a round tower with a narrow waist, between two tall glass fins. */
function warsawSpire(kit: Kit, x: number, z: number) {
  const plan = (t: number) => {
    const size = 1 + 0.62 * (t - 0.55) ** 2 - 0.1;
    return oval(x, z, 5.4 * size, 3.6 * size, 28);
  };
  kit.loft(sections(0, 18, 12, plan), { ...glass(0.5, 0.7), round: true }, 5);
  for (const side of [-1, 1]) {
    const fin = (t: number) => box(x + side * (2.55 + 1.9 * (t - 0.55) ** 2), z, 0.16, 2.6 - t * 0.9);
    kit.loft(sections(0, side > 0 ? 22 : 20.6, 12, fin), { tone: 2, edge: 0.9 }, 6);
  }
}

/** Złota 44: a sail that leans out over the street and ends in a slanted peak. */
function zlota44(kit: Kit, x: number, z: number) {
  const plan = (t: number): Corner[] => {
    const belly = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.7;
    const cut = Math.max(0, t - 0.62) / 0.38;
    const right = 2.7 - cut ** 1.5 * 3.6;
    return [
      [x - 2.6, z + 1.7],
      [x + right, z + 1.7 - cut * 0.7],
      [x + right + belly * 0.8, z],
      [x + right, z - 1.7 + cut * 0.7],
      [x - 2.6, z - 1.7],
    ];
  };
  kit.block(box(x, z, 8, 6), 0, 1.8, glass(0.4), 7);
  kit.loft(sections(1.8, 19.2, 16, plan), glass(0.5, 0.75), 8);
}

/** The towers that make Warsaw's skyline, roughly where they stand around the Palace. */
function addLandmarks(kit: Kit) {
  zlota44(kit, -23, 11.6);
  varso(kit, -36, 24.6);
  warsawSpire(kit, -59, -11);
  // InterContinental, with its open corner.
  kit.block(box(-23.8, -0.6, 4.4, 3), 0, 16.4, glass(0.5), 9);
  kit.block(box(-21, 1.2, 1.2, 3.6), 7.6, 15, glass(0.5), 10);
  // Rondo 1, half round.
  kit.block(box(-36.6, -12.5, 2.6, 5), 0, 15.9, glass(0.55), 11);
  kit.block(oval(-35, -12.5, 5, 5, 20), 0, 17.6, { ...glass(0.5), round: true }, 12);
  kit.block(box(-36.4, -12.5, 0.14), 17.6, 19.4, MAST);
  // Q22, cut like a crystal.
  kit.loft(
    [
      { y: 0, plan: box(-47, -24, 4.8, 4.4) },
      { y: 7, plan: box(-47, -24, 4.8, 4.4) },
      { y: 15.5, plan: box(-46.6, -24.2, 3.6, 3.4) },
      { y: 17.4, plan: box(-46.2, -24.4, 2.2, 1.6) },
    ],
    glass(0.5, 0.8),
    13,
  );
  // Warsaw Trade Tower, Skyliner and Warsaw Unit.
  kit.block(oval(-59, 12, 4.4, 4.4, 20), 0, 16.6, { ...glass(0.45), round: true }, 14);
  kit.block(box(-59, 13.4, 3.6, 2.8), 0, 18.4, glass(0.4), 15);
  kit.block(box(-59, 13.4, 0.2), 18.4, 21, MAST);
  kit.block(box(-71, 1, 4.4, 4.4, 0.2), 0, 19.5, glass(0.5), 16, box(-71.3, 1, 3.4, 4, 0.2));
  kit.block(box(-71, -24, 4.8, 3.2), 0, 18, glass(0.5, 0.7), 17);
  kit.block(box(-71, -24, 3.4, 2.4), 18, 20.2, glass(0.3), 18);
  // The hotel at the corner of Marszałkowska.
  kit.block(box(12, 26, 3, 3), 0, 10.6, glass(0.5, 0.3), 19);
}

const TAKEN = [
  [-23, 12],
  [-35, 24],
  [-59, -12],
  [-23, 0],
  [-35, -12],
  [-47, -24],
  [-59, 12],
  [-71, 0],
  [-71, -24],
];

/** Everything around the Palace: landmarks, and blocks of houses along the street grid. */
export function addCity(kit: Kit, small: boolean) {
  addLandmarks(kit);
  const random = randomizer(1955);
  const reach = small ? 92 : 126;
  const centre = (first: number, i: number) => Math.sign(i) * (first + STREETS.pitch * (Math.abs(i) - 0.5));
  for (let i = -10; i <= 10; i++) {
    for (let j = -10; j <= 10; j++) {
      // The middle column and rows hold Parade Square, which is wider than one block.
      const xs = i === 0 ? [-11, 0, 11] : [centre(STREETS.x, i)];
      const zs = j === 0 ? [-12, 0, 12] : [centre(STREETS.z, j)];
      for (const x of xs)
        for (const z of zs) {
          const away = Math.hypot(x, z);
          const onSquare = i === 0 && j === 0;
          // Open ground in the east, so that the first view stands free.
          const inFront = x > 0 && x < 40 && Math.abs(z) < 19;
          if (away > reach || onSquare || inFront || TAKEN.some(([a, b]) => Math.hypot(a - x, b - z) < 3) || (x === 11 && j === 1))
            continue;
          const west = Math.exp(-((x + 45) ** 2) / 900 - z ** 2 / 1100);
          for (const [a, b] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            if (random() < 0.08) continue;
            const width = 3 + random() * 1.5;
            const depth = 3 + random() * 1.5;
            const [cx, cz] = [x + a * 2.35, z + b * 2.35];
            const height = 1.3 + random() * 1.9 + (random() < west * 0.5 ? 3 + random() * 9 * west : 0);
            const high = height > 5;
            const finish: Finish = high ? glass(0.55, 0.25) : { tone: 0, pane: [0.42, 0.36], lit: 0.6, edge: 0.05 };
            kit.block(box(cx, cz, width, depth), 0, height, finish, random() * 90);
            if (!small && random() < 0.45)
              kit.block(box(cx + random() - 0.5, cz + random() - 0.5, width * 0.4, depth * 0.35), height, height + 0.35, {
                tone: high ? 2 : 0,
              });
          }
        }
    }
  }
}
