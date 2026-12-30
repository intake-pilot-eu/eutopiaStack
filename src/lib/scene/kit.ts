import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/** A corner of a floor plan: x points east, z points south. One unit is ten metres. */
export type Corner = [x: number, z: number];
/** A floor plan at a certain height. */
export type Section = { y: number; plan: Corner[] };

/** What a wall is made of. The shader in materials.ts reads these numbers. */
export type Finish = {
  /** 0 city, 1 stone of the Palace, 2 glass tower. */
  tone: 0 | 1 | 2;
  /** Width and height of a window with its frame. Without it, the wall is blank. */
  pane?: [number, number];
  /** Share of windows with the light on, from 0 to 1. */
  lit?: number;
  /** Strength of the light along the edges. */
  edge?: number;
  /** Round walls only light up along the top and the bottom. */
  round?: boolean;
};

export function box(x: number, z: number, width: number, depth = width, turn = 0): Corner[] {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [w, d] = [width / 2, depth / 2];
  return (
    [
      [-w, d],
      [w, d],
      [w, -d],
      [-w, -d],
    ] as Corner[]
  ).map(([a, b]) => [x + a * cos + b * sin, z - a * sin + b * cos]);
}

export function oval(x: number, z: number, width: number, depth = width, sides = 24, turn = 0): Corner[] {
  return Array.from({ length: sides }, (_, i) => {
    const angle = turn - (i / sides) * Math.PI * 2;
    return [x + (Math.cos(angle) * width) / 2, z + (Math.sin(angle) * depth) / 2];
  });
}

/** Collects walls and roofs into one geometry, so that the whole city is a single draw call. */
export class Kit {
  private position: number[] = [];
  private normal: number[] = [];
  private face: number[] = [];
  private style: number[] = [];
  private tone: number[] = [];
  private index: number[] = [];

  /** Walls that connect floor plans with the same number of corners, and a flat roof. */
  loft(sections: Section[], finish: Finish, seed = 0) {
    const { tone, pane = [0, 0], lit = 0, edge = 0, round = false } = finish;
    const base = sections[0].y;
    const height = sections[sections.length - 1].y - base;
    const count = sections[0].plan.length;
    const [a, b, up, out] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    const put = (x: number, y: number, z: number, n: Vector3, face: number[], panes: boolean) => {
      this.position.push(x, y, z);
      this.normal.push(n.x, n.y, n.z);
      this.face.push(...face);
      this.style.push(panes ? pane[0] : 0, pane[1], lit, edge);
      this.tone.push(tone, seed);
      return this.position.length / 3 - 1;
    };
    /** Outward direction of the wall between two corners. */
    const facing = (level: number, i: number, target: Vector3) => {
      const low = sections[level];
      const high = sections[level + 1];
      const [p, q, r] = [low.plan[(i + count) % count], low.plan[(i + 1) % count], high.plan[(i + count) % count]];
      a.set(q[0] - p[0], 0, q[1] - p[1]);
      up.set(r[0] - p[0], high.y - low.y, r[1] - p[1]);
      return target.copy(a.cross(up).normalize());
    };
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      for (let level = 0; level < sections.length - 1; level++) {
        const [low, high] = [sections[level], sections[level + 1]];
        facing(level, i, out);
        const [left, right] = [out.clone(), out.clone()];
        if (round) {
          left.add(facing(level, i - 1, b)).normalize();
          right.add(facing(level, next, b)).normalize();
        }
        const corners = [
          { at: low, i, side: -1, n: left },
          { at: low, i: next, side: 1, n: right },
          { at: high, i: next, side: 1, n: right },
          { at: high, i, side: -1, n: left },
        ].map(({ at, i: corner, side, n }) => {
          const [p, q] = [at.plan[i], at.plan[next]];
          const width = Math.hypot(q[0] - p[0], q[1] - p[1]);
          // On round walls, windows continue around the corner.
          const u = round ? (i + (side + 1) / 2) * width : (side * width) / 2;
          return put(at.plan[corner][0], at.y, at.plan[corner][1], n, [u, at.y - base, round ? -1 : width, height], true);
        });
        this.index.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
      }
    }
    const top = sections[sections.length - 1];
    out.set(0, 1, 0);
    const roof = top.plan.map(([x, z]) => put(x, top.y, z, out, [0, 0, -1, 0], false));
    for (let i = 1; i < count - 1; i++) this.index.push(roof[0], roof[i], roof[i + 1]);
  }

  /** A straight block, or a tapered one when `top` is given. */
  block(plan: Corner[], from: number, to: number, finish: Finish, seed = 0, top = plan) {
    this.loft(
      [
        { y: from, plan },
        { y: to, plan: top },
      ],
      finish,
      seed,
    );
  }

  build() {
    const geometry = new BufferGeometry();
    const add = (name: string, values: number[], size: number) =>
      geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
    add("position", this.position, 3);
    add("normal", this.normal, 3);
    add("aFace", this.face, 4);
    add("aStyle", this.style, 4);
    add("aTone", this.tone, 2);
    geometry.setIndex(this.index);
    return geometry;
  }
}
