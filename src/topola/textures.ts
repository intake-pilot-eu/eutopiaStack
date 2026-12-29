import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/** Repeatable noise, so that the scene looks the same on every visit. */
export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Paint = (g: CanvasRenderingContext2D, w: number, h: number, random: () => number) => void;

/** Draws a tile and scales it so that texture coordinates can be given in metres. */
function tile(w: number, h: number, metres: [number, number], paint: Paint, colour = true): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d")!, w, h, rng(w * 31 + h));
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / metres[0], 1 / metres[1]);
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const hsl = (h: number, s: number, l: number) => `hsl(${h} ${s}% ${l}%)`;

function speckle(g: CanvasRenderingContext2D, w: number, h: number, random: () => number, amount: number, alpha: number) {
  for (let i = 0; i < amount; i++) {
    g.fillStyle = random() > 0.5 ? `rgba(255,255,255,${alpha * random()})` : `rgba(0,0,0,${alpha * random()})`;
    const s = 1 + random() * 2.5;
    g.fillRect(random() * w, random() * h, s, s);
  }
}

function bricks(bump: boolean): Paint {
  return (g, w, h, random) => {
    const columns = 8;
    const rows = 20;
    const bw = w / columns;
    const bh = h / rows;
    g.fillStyle = bump ? "#333" : "#a08f80";
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      // Flemish bond: long and short bricks take turns.
      let x = r % 2 ? -bw * 0.5 : 0;
      for (let c = 0; x < w; c++) {
        const length = (c % 2 ? 0.66 : 1.34) * bw;
        const tone = random();
        const shade = bump ? `rgb(${190 + tone * 50} ${190 + tone * 50} ${190 + tone * 50})` : hsl(10 + tone * 8, 32 + random() * 11, 27 + tone * 12);
        g.fillStyle = shade;
        g.fillRect(x + 1.5, r * bh + 1.8, length - 3, bh - 3.6);
        if (x < 0) g.fillRect(x + w + 1.5, r * bh + 1.8, length - 3, bh - 3.6);
        x += length;
      }
    }
    if (!bump) speckle(g, w, h, random, 9000, 0.16);
  };
}

const boards =
  (count: number, hue: number, sat: number, light: number, seams: boolean): Paint =>
  (g, w, h, random) => {
    const bw = w / count;
    for (let i = 0; i < count; i++) {
      const joint = random() * h;
      for (const [y0, y1] of [[0, joint], [joint, h]]) {
        const l = light + (random() - 0.5) * (seams ? 11 : 3);
        g.fillStyle = hsl(hue + random() * 4, sat, l);
        g.fillRect(i * bw, y0, bw + 1, y1 - y0);
        g.save();
        g.beginPath();
        g.rect(i * bw, y0, bw, y1 - y0);
        g.clip();
        for (let k = 0; k < 26; k++) {
          const x = (i + random()) * bw;
          g.strokeStyle = `rgba(50,24,8,${0.05 + random() * 0.15})`;
          g.lineWidth = 0.6 + random() * 1.8;
          g.beginPath();
          g.moveTo(x, y0);
          g.bezierCurveTo(x + (random() - 0.5) * 14, y0 + (y1 - y0) * 0.3, x + (random() - 0.5) * 14, y0 + (y1 - y0) * 0.7, x, y1);
          g.stroke();
        }
        g.restore();
        if (seams) {
          g.fillStyle = "rgba(25,12,4,.55)";
          g.fillRect(i * bw, y1 - 1.5, bw, 1.5);
        }
      }
      if (seams) {
        g.fillStyle = "rgba(25,12,4,.5)";
        g.fillRect(i * bw, 0, 1.5, h);
      }
    }
  };

const weave =
  (base: string, step: number): Paint =>
  (g, w, h, random) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        g.fillStyle = (x / step + y / step) % 2 ? `rgba(255,255,255,${random() * 0.13})` : `rgba(0,0,0,${random() * 0.17})`;
        g.fillRect(x, y, step, step);
      }
    }
  };

const paving: Paint = (g, w, h, random) => {
  g.fillStyle = "#6f6a63";
  g.fillRect(0, 0, w, h);
  const n = 6;
  const s = w / n;
  for (let r = 0; r < n; r++) {
    for (let c = -1; c < n; c++) {
      const l = 55 + random() * 9;
      g.fillStyle = hsl(34, 7, l);
      const x = c * s + (r % 2 ? s / 2 : 0);
      g.fillRect(x + 1, r * s + 1, s - 2, s - 2);
      if (x < 0) g.fillRect(x + w + 1, r * s + 1, s - 2, s - 2);
    }
  }
  speckle(g, w, h, random, 5000, 0.12);
};

const noise =
  (base: string, amount: number, alpha: number): Paint =>
  (g, w, h, random) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, random, amount, alpha);
  };

const grass: Paint = (g, w, h, random) => {
  g.fillStyle = "#46542c";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    g.strokeStyle = hsl(70 + random() * 28, 28 + random() * 16, 20 + random() * 18);
    const x = random() * w;
    const y = random() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (random() - 0.5) * 6, y - 3 - random() * 6);
    g.stroke();
  }
};

/** Windows of the houses further away. `lit` paints only the ones with lights on. */
const houseWindows =
  (lit: boolean): Paint =>
  (g, w, h, random) => {
    g.fillStyle = lit ? "#000" : "#fff";
    g.fillRect(0, 0, w, h);
    const n = 6;
    const cw = w / n;
    const ch = h / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const on = random() > 0.62;
        const warm = 26 + random() * 16;
        g.fillStyle = lit ? (on ? hsl(warm, 85, 40 + random() * 22) : "#000") : "#39434b";
        g.fillRect((c + 0.3) * cw, (r + 0.24) * ch, cw * 0.4, ch * 0.52);
      }
    }
  };

/** The room you glimpse behind an apartment window from the street. Painted light, tinted per apartment. */
const glimpse =
  (variant: number): Paint =>
  (g, w, h) => {
    const wall = g.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, "#fff3dd");
    wall.addColorStop(0.65, "#d9b88c");
    wall.addColorStop(1, "#7c5a3c");
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    const lampX = [0.3, 0.68, 0.5][variant] * w;
    const glow = g.createRadialGradient(lampX, h * 0.34, 4, lampX, h * 0.34, w * 0.42);
    glow.addColorStop(0, "rgba(255,255,240,1)");
    glow.addColorStop(1, "rgba(255,230,180,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#4a3728";
    if (variant === 0) {
      g.fillRect(w * 0.55, h * 0.62, w * 0.36, h * 0.2);
      g.fillRect(w * 0.6, h * 0.22, w * 0.24, h * 0.22);
    } else if (variant === 1) {
      g.fillRect(w * 0.08, h * 0.2, w * 0.2, h * 0.8);
      g.fillRect(w * 0.45, h * 0.7, w * 0.4, h * 0.05);
    } else {
      g.fillRect(w * 0.1, h * 0.6, w * 0.32, h * 0.24);
      g.fillRect(w * 0.7, h * 0.3, w * 0.18, h * 0.7);
    }
    g.fillStyle = "#2a2320";
    g.fillRect(lampX - 1, 0, 2, h * 0.26);
    g.fillStyle = "rgba(245,236,218,.86)";
    g.fillRect(0, 0, w * 0.08, h);
    g.fillRect(w * 0.92, 0, w * 0.08, h);
  };

export function makeTextures() {
  return {
    brick: tile(1024, 768, [2.1, 1.54], bricks(false)),
    brickBump: tile(1024, 768, [2.1, 1.54], bricks(true), false),
    floor: tile(1024, 1024, [1.28, 2.6], boards(8, 31, 34, 58, true)),
    oak: tile(512, 512, [0.8, 1.6], boards(2, 30, 34, 47, false)),
    fabric: tile(256, 256, [0.3, 0.3], weave("#ffffff", 4)),
    rug: tile(256, 256, [0.5, 0.5], weave("#d8c8aa", 8)),
    paving: tile(512, 512, [3, 3], paving),
    asphalt: tile(512, 512, [4, 4], noise("#4b4d50", 16000, 0.2)),
    grass: tile(512, 512, [4, 4], grass),
    windows: tile(384, 384, [19.2, 19.2], houseWindows(false)),
    windowsLit: tile(384, 384, [19.2, 19.2], houseWindows(true)),
    glimpses: [0, 1, 2].map((v) => tile(256, 160, [1, 1], glimpse(v))),
  };
}
export type Textures = ReturnType<typeof makeTextures>;

/** Soft round spot, used for light pools and lamp halos. */
export function spotTexture() {
  return tile(128, 128, [1, 1], (g, w) => {
    const glow = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.35, "rgba(255,255,255,.4)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, w);
  });
}

/** White letters on the navy enamel plate by the entrance. */
export function plateTexture() {
  return tile(512, 320, [1, 1], (g, w, h) => {
    g.fillStyle = "#17344f";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#fff";
    g.lineWidth = 8;
    g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.font = "700 64px sans-serif";
    g.fillText("Topola", w / 2, 96);
    g.font = "700 180px sans-serif";
    g.fillText("9", w / 2, 262);
  });
}
