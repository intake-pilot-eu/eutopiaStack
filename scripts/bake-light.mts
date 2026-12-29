/**
 * Works out how light falls inside apartment 403 and writes public/topola/light.png.
 * Red holds daylight (sky through the window, plus the sun bouncing off the floor), green holds the lamps, blue is unused.
 * Values are stored as square roots, so dark corners keep their detail.
 *
 *   npm run bake
 */
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { ATLAS, BOXES, LAMPS, OPENING, TINT, faceAxes, layoutPatches, type Patch, type Vec3 } from "../src/topola/flat.ts";

const SAMPLES = Number(process.env.SAMPLES ?? 48);
const BOUNCES = 3;
const SUN: Vec3 = normalise([-0.62, 0.5, 0.72]);

let seed: number = isMainThread ? 9 : 9 + workerData * 7919;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function normalise(a: Vec3): Vec3 {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
}

const count = BOXES.length;
const lo = new Float64Array(count * 3);
const hi = new Float64Array(count * 3);
BOXES.forEach((b, i) => {
  for (let a = 0; a < 3; a++) {
    lo[i * 3 + a] = b.min[a];
    hi[i * 3 + a] = b.max[a];
  }
});
const grey = BOXES.map((b) => TINT[b.surface][0] * 0.4 + TINT[b.surface][1] * 0.45 + TINT[b.surface][2] * 0.15);

const hit = { t: 0, box: -1, axis: 0 };
function trace(o: Vec3, d: Vec3, far: number) {
  hit.t = far;
  hit.box = -1;
  const ix = 1 / d[0];
  const iy = 1 / d[1];
  const iz = 1 / d[2];
  for (let i = 0; i < count; i++) {
    const k = i * 3;
    const x0 = (lo[k] - o[0]) * ix, x1 = (hi[k] - o[0]) * ix;
    const y0 = (lo[k + 1] - o[1]) * iy, y1 = (hi[k + 1] - o[1]) * iy;
    const z0 = (lo[k + 2] - o[2]) * iz, z1 = (hi[k + 2] - o[2]) * iz;
    const nx = Math.min(x0, x1), ny = Math.min(y0, y1), nz = Math.min(z0, z1);
    const near = Math.max(nx, ny, nz);
    const exit = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
    if (near > 1e-5 && near <= exit && near < hit.t) {
      hit.t = near;
      hit.box = i;
      hit.axis = near === nx ? 0 : near === ny ? 1 : 2;
    }
  }
  return hit.box >= 0;
}

/** Sky brightness for a ray that leaves through the window. The balcony above and the street below are darker. */
function sky(d: Vec3) {
  return d[1] > 0 ? 1 + 0.5 * d[1] : 0.35;
}
const inOpening = (x: number, y: number) => x > OPENING.x0 && x < OPENING.x1 && y > 0 && y < OPENING.height;

/** Checks every lamp, or one lamp at random standing in for all of them. */
function lamps(p: Vec3, n: Vec3, all: boolean) {
  let sum = 0;
  const first = all ? 0 : Math.floor(random() * LAMPS.length);
  for (let i = first; i < (all ? LAMPS.length : first + 1); i++) {
    const lamp = LAMPS[i];
    const at: Vec3 = [0, 1, 2].map((a) => lamp.at[a] + (random() * 2 - 1) * lamp.size) as Vec3;
    const v: Vec3 = [at[0] - p[0], at[1] - p[1], at[2] - p[2]];
    const r = Math.hypot(...v);
    const d: Vec3 = [v[0] / r, v[1] / r, v[2] / r];
    const cos = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
    if (cos <= 0 || trace(p, d, r)) continue;
    sum += (lamp.power * cos) / Math.max(r * r, 0.05);
  }
  return all ? sum : sum * LAMPS.length;
}
function sun(p: Vec3, n: Vec3) {
  const cos = SUN[0] * n[0] + SUN[1] * n[1] + SUN[2] * n[2];
  if (cos <= 0) return 0;
  const t = -p[2] / SUN[2];
  if (!inOpening(p[0] + SUN[0] * t, p[1] + SUN[1] * t)) return 0;
  return trace(p, SUN, 50) ? 0 : cos * 5;
}

/** Light that arrives straight from lamps, then daylight and lamplight that bounced around the room. */
function shade(p: Vec3, n: Vec3): [number, number, number] {
  let day = 0;
  const direct = lamps(p, n, true);
  let night = 0;
  let weight = 1;
  let o = p;
  let normal = n;
  for (let bounce = 0; bounce < BOUNCES; bounce++) {
    const z = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    const d = normalise([normal[0] + r * Math.cos(a) + 1e-6, normal[1] + r * Math.sin(a) + 1e-6, normal[2] + z + 1e-6]);
    if (!trace(o, d, 100)) {
      if (d[2] > 0) day += weight * sky(d) * 3;
      break;
    }
    const { t, box, axis } = hit;
    weight *= grey[box];
    const next: Vec3 = [0, 0, 0];
    next[axis] = d[axis] > 0 ? -1 : 1;
    o = [o[0] + d[0] * t + next[0] * 1e-3, o[1] + d[1] * t + next[1] * 1e-3, o[2] + d[2] * t + next[2] * 1e-3];
    normal = next;
    day += weight * sun(o, normal);
    night += weight * lamps(o, normal, false);
  }
  return [direct, day, night];
}

function inside([x, y, z]: Vec3) {
  for (let k = 0; k < count * 3; k += 3) {
    if (x > lo[k] && x < hi[k] && y > lo[k + 1] && y < hi[k + 1] && z > lo[k + 2] && z < hi[k + 2]) return true;
  }
  return false;
}

const threads = availableParallelism();
const data = new Float32Array(ATLAS * ATLAS * 2);
const patches = layoutPatches(BOXES);
const started = Date.now();

function bakePatch(patch: Patch) {
  const b = BOXES[patch.box];
  const { n, u, v, sign } = faceAxes(patch.face);
  const normal: Vec3 = [0, 0, 0];
  normal[n] = sign;
  const local = new Float32Array(patch.w * patch.h * 3);
  const valid = new Uint8Array(patch.w * patch.h);
  for (let j = 0; j < patch.h; j++) {
    for (let i = 0; i < patch.w; i++) {
      const at = j * patch.w + i;
      const sum = [0, 0, 0];
      let used = 0;
      for (let s = 0; s < SAMPLES; s++) {
        const p: Vec3 = [0, 0, 0];
        p[u] = b.min[u] + ((i + random()) / patch.w) * (b.max[u] - b.min[u]);
        p[v] = b.min[v] + ((j + random()) / patch.h) * (b.max[v] - b.min[v]);
        p[n] = (sign > 0 ? b.max[n] : b.min[n]) + sign * 2e-3;
        if (inside(p)) {
          if (s === 11 && used === 0) break;
          continue;
        }
        shade(p, normal).forEach((value, c) => (sum[c] += value));
        used++;
      }
      if (used > 4) {
        valid[at] = 1;
        for (let c = 0; c < 3; c++) local[at * 3 + c] = sum[c] / used;
      }
    }
  }
  // Bounced light changes slowly, so it can be smoothed far more than the light straight from a lamp.
  const direct = smooth(local, valid, patch.w, patch.h, 0, 1);
  const day = smooth(local, valid, patch.w, patch.h, 1, 7);
  const night = smooth(local, valid, patch.w, patch.h, 2, 7);
  for (let j = -2; j < patch.h + 2; j++) {
    for (let i = -2; i < patch.w + 2; i++) {
      const at = Math.min(patch.h - 1, Math.max(0, j)) * patch.w + Math.min(patch.w - 1, Math.max(0, i));
      const out = ((patch.y + j) * ATLAS + patch.x + i) * 2;
      data[out] = day[at];
      data[out + 1] = direct[at] + night[at];
    }
  }
}

/** Gaussian blur in two passes. It skips points hidden inside other boxes. */
function smooth(source: Float32Array, valid: Uint8Array, w: number, h: number, channel: number, radius: number) {
  let values = Float32Array.from(valid, (ok, i) => (ok ? source[i * 3 + channel] : 0));
  let weights = Float32Array.from(valid);
  for (const step of [1, w]) {
    const nextValues = new Float32Array(w * h);
    const nextWeights = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const at = y * w + x;
        for (let k = -radius; k <= radius; k++) {
          const along = (step === 1 ? x : y) + k;
          if (along < 0 || along >= (step === 1 ? w : h)) continue;
          const g = Math.exp((-3 * k * k) / ((radius + 0.5) * (radius + 0.5)));
          nextValues[at] += values[at + k * step] * g;
          nextWeights[at] += weights[at + k * step] * g;
        }
      }
    }
    values = nextValues;
    weights = nextWeights;
  }
  return values.map((value, i) => (weights[i] > 0.05 ? value / weights[i] : 0));
}

if (!isMainThread) {
  // Big faces first, dealt out in turn, so that every thread gets a similar share.
  [...patches].sort((a, b) => b.w * b.h - a.w * a.h).forEach((patch, i) => {
    if (i % threads === workerData) bakePatch(patch);
  });
  parentPort!.postMessage(data);
} else {
  await Promise.all(
    Array.from({ length: threads }, (_, i) =>
      new Promise<void>((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: i });
        worker.on("message", (part: Float32Array) => {
          for (let k = 0; k < part.length; k++) data[k] += part[k];
          resolve();
        });
        worker.on("error", reject);
      }),
    ),
  );
  save();
}

function save() {
/** 8 in the scene equals full white in the file. */
const RANGE = 8;
const raw = Buffer.alloc(ATLAS * (ATLAS * 3 + 1));
for (let y = 0; y < ATLAS; y++) {
  for (let x = 0; x < ATLAS; x++) {
    const from = (y * ATLAS + x) * 2;
    const to = y * (ATLAS * 3 + 1) + 1 + x * 3;
    raw[to] = Math.min(255, Math.round(Math.sqrt(data[from] / RANGE) * 255));
    raw[to + 1] = Math.min(255, Math.round(Math.sqrt(data[from + 1] / RANGE) * 255));
  }
}

const table = Array.from({ length: 256 }, (_, i) => {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (bytes: Buffer) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = table[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type: string, body: Buffer) => {
  const head = Buffer.concat([Buffer.from(type), body]);
  const out = Buffer.alloc(body.length + 12);
  out.writeUInt32BE(body.length, 0);
  head.copy(out, 4);
  out.writeUInt32BE(crc(head), body.length + 8);
  return out;
};
const header = Buffer.alloc(13);
header.writeUInt32BE(ATLAS, 0);
header.writeUInt32BE(ATLAS, 4);
header.set([8, 2, 0, 0, 0], 8);
writeFileSync(
  new URL("../public/topola/light.png", import.meta.url),
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]),
);
console.log(`Baked ${patches.length} faces in ${Math.round((Date.now() - started) / 1000)} s`);
}
