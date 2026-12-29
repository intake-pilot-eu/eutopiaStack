import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D, Path, PlaneGeometry, ShaderChunk, Shape, SphereGeometry, Vector2,
  type Material, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ATLAS, BOXES, OPENING, ROOM, TINT, faceAxes, layoutPatches, type Box, type Surface, type Vec3 } from "./flat";
import { FLATS, SHOW_FLAT } from "./flats";
import { plateTexture, rng, spotTexture, type Textures } from "./textures";

/* World: metres, street side is +z, the facade stands at z = 0. */
export const GROUND = 4.2;
export const STOREY = 3.1;
export const WALL = 0.4;
const BAYS = [-11.4, -6.4, -0.1, 7.1, 11.4];
const DOORS = [2.6, 3.7, OPENING.x1 - OPENING.x0, 2.2];
export const ROOF = GROUND + STOREY * 4;
export const FLAT_ORIGIN: Vec3 = [0, GROUND + STOREY * 3, -WALL];

export const bayCentre = (column: number) => (column === 2 ? 3.5 : (BAYS[column] + BAYS[column + 1]) / 2);
export const bayWidth = (column: number) => BAYS[column + 1] - BAYS[column];

/** Collects simple shapes and merges them into one mesh per material. */
class Batch {
  private parts = new Map<Material, BufferGeometry[]>();
  add(material: Material, geometry: BufferGeometry) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    this.parts.set(material, [...(this.parts.get(material) ?? []), flat]);
  }
  /** Box with texture coordinates in metres. */
  box(material: Material, min: Vec3, max: Vec3) {
    this.add(material, metricBox(min, max));
  }
  tube(material: Material, x: number, y0: number, y1: number, z: number, r0: number, r1 = r0) {
    this.add(material, new CylinderGeometry(r1, r0, y1 - y0, 12).translate(x, (y0 + y1) / 2, z));
  }
  into(group: Group, cast = true, receive = true) {
    for (const [material, list] of this.parts) {
      const mesh = new Mesh(mergeGeometries(list), material);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      group.add(mesh);
    }
  }
}

function metricBox(min: Vec3, max: Vec3) {
  const geometry = new BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2])
    .toNonIndexed()
    .translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const side = Math.abs(normal.getX(i)) > 0.5;
    const top = Math.abs(normal.getY(i)) > 0.5;
    uv.setXY(i, side ? position.getZ(i) : position.getX(i), top ? position.getZ(i) : position.getY(i));
  }
  return geometry;
}

/* ---------- Interior light ---------- */

/** How strong daylight and lamps are right now. Shared by every surface inside the apartment. */
export const lightLevels = { day: { value: 1 }, lamp: { value: 0 } };
const LAMP_COLOUR = "vec3(1.0, 0.66, 0.36)";
const DAY_COLOUR = "vec3(1.0, 0.95, 0.88)";

/** Swaps the room's ambient light for the baked one. `fixed` is for small round objects without a place in the lightmap. */
function useBakedLight<T extends MeshStandardMaterial | MeshLambertMaterial>(material: T, fixed?: [number, number]): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDay = lightLevels.day;
    shader.uniforms.uLamp = lightLevels.lamp;
    const sample = fixed ? `vec2(${fixed[0].toFixed(3)}, ${fixed[1].toFixed(3)})` : "pow(texture2D(lightMap, vLightMapUv).rg, vec2(2.0)) * 8.0";
    const chunk = ShaderChunk.lights_fragment_maps
      .replace("irradiance += getIBLIrradiance( geometryNormal );", "")
      .replace(
        "#if defined( RE_IndirectDiffuse )",
        `#if defined( RE_IndirectDiffuse )
          vec2 baked = ${sample};
          irradiance = baked.x * uDay * ${DAY_COLOUR} + baked.y * uLamp * ${LAMP_COLOUR};`,
      )
      .replace("irradiance += lightMapIrradiance;", "")
      .replace("radiance += iblRadiance;", "radiance += iblRadiance * min(1.0, baked.x * uDay);");
    shader.fragmentShader = `uniform float uDay;\nuniform float uLamp;\n${shader.fragmentShader}`.replace("#include <lights_fragment_maps>", chunk);
  };
  material.customProgramCacheKey = () => `baked-${fixed ?? "map"}`;
  return material;
}

/** Each face of the box gets metric texture coordinates and its own rectangle of the lightmap. */
function litBox(item: Box, patches: ReturnType<typeof layoutPatches>) {
  const size = [0, 1, 2].map((a) => item.max[a] - item.min[a]);
  const geometry = item.round
    ? new RoundedBoxGeometry(size[0], size[1], size[2], item.round > 0.03 ? 4 : 2, item.round)
    : new BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
  geometry.translate((item.min[0] + item.max[0]) / 2, (item.min[1] + item.max[1]) / 2, (item.min[2] + item.max[2]) / 2);
  const { position, uv } = geometry.attributes;
  const uv1 = new Float32Array(position.count * 2);
  const perFace = position.count / 6;
  const keep: number[] = [];
  const faces = ["+x", "-x", "+y", "-y", "+z", "-z"];
  for (const patch of patches) {
    const { u, v } = faceAxes(patch.face);
    const start = faces.indexOf(patch.face) * perFace;
    for (let i = start; i < start + perFace; i++) {
      const p = [position.getX(i), position.getY(i), position.getZ(i)];
      const along = (axis: number) => Math.min(1, Math.max(0, (p[axis] - item.min[axis]) / size[axis]));
      uv1[i * 2] = (patch.x + 0.5 + along(u) * (patch.w - 1)) / ATLAS;
      uv1[i * 2 + 1] = (patch.y + 0.5 + along(v) * (patch.h - 1)) / ATLAS;
      // Table tops and shelves run their grain lengthways.
      const flat = patch.face[1] === "y" && item.surface === "oak";
      uv.setXY(i, p[flat ? v : u], p[flat ? u : v]);
      keep.push(i);
    }
  }
  geometry.setAttribute("uv1", new BufferAttribute(uv1, 2));
  if (keep.length === position.count) return geometry;
  const cut = new BufferGeometry();
  for (const name of ["position", "normal", "uv", "uv1"] as const) {
    const from = geometry.attributes[name];
    const values = new Float32Array(keep.length * from.itemSize);
    keep.forEach((i, k) => {
      for (let c = 0; c < from.itemSize; c++) values[k * from.itemSize + c] = from.array[i * from.itemSize + c];
    });
    cut.setAttribute(name, new BufferAttribute(values, from.itemSize));
  }
  return cut;
}

export function buildApartment(textures: Textures, lightMap: Texture) {
  const group = new Group();
  // A hair behind the facade, so that the two walls do not flicker.
  group.position.set(FLAT_ORIGIN[0], FLAT_ORIGIN[1], FLAT_ORIGIN[2] - 0.012);
  const maps: Partial<Record<Surface, Texture>> = {
    oakFloor: textures.floor, brick: textures.brick, oak: textures.oak, sofa: textures.fabric, cushionYellow: textures.fabric,
    cushionBrick: textures.fabric, linen: textures.fabric, rug: textures.rug,
  };
  const ownColour: Surface[] = ["oakFloor", "brick", "oak", "rug"];
  const patches = layoutPatches(BOXES);
  const bySurface = new Map<Surface, BufferGeometry[]>();
  BOXES.forEach((item, index) => {
    const geometry = litBox(item, patches.filter((patch) => patch.box === index));
    bySurface.set(item.surface, [...(bySurface.get(item.surface) ?? []), geometry]);
  });
  for (const [surface, list] of bySurface) {
    const options = {
      map: maps[surface] ?? null,
      color: ownColour.includes(surface) ? new Color("#fff") : new Color(...TINT[surface]),
      lightMap,
    };
    const material = ["oakFloor", "stone", "metal", "door"].includes(surface)
      ? new MeshStandardMaterial({ ...options, roughness: surface === "oakFloor" ? 0.42 : 0.35, metalness: 0 })
      : new MeshLambertMaterial(options);
    const mesh = new Mesh(mergeGeometries(list), useBakedLight(material));
    mesh.receiveShadow = true;
    mesh.castShadow = !["ceiling", "plaster", "brick", "oakFloor"].includes(surface);
    group.add(mesh);
  }

  // Lamps, bowls and plants are round, so they are drawn on top of the boxes.
  const soft = (color: string, day = 0.9, lamp = 1.1) => useBakedLight(new MeshLambertMaterial({ color, side: DoubleSide }), [day, lamp]);
  const glow = new MeshBasicMaterial({ color: "#ffdca6" });
  const metal = soft("#17191b", 0.6, 0.8);
  const clay = soft("#b9593d");
  const cream = soft("#ece2cf");
  const batch = new Batch();
  const lathe = (points: [number, number][], x: number, y: number, z: number) =>
    new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), 28).translate(x, y, z);

  // Pendant over the table.
  batch.tube(metal, 5.3, 1.86, ROOM.height, -3.92, 0.006);
  batch.add(metal, lathe([[0.02, 0.2], [0.1, 0.18], [0.24, 0]], 5.3, 1.7, -3.92));
  batch.add(glow, new SphereGeometry(0.07, 16, 12).translate(5.3, 1.74, -3.92));
  // Floor lamp behind the sofa.
  batch.tube(metal, 0.5, 0, 0.02, -4.25, 0.15);
  batch.tube(metal, 0.5, 0.02, 1.5, -4.25, 0.012);
  batch.add(glow, new CylinderGeometry(0.14, 0.2, 0.3, 28, 1, true).translate(0.5, 1.6, -4.25));
  // Lamp on the sideboard.
  batch.add(clay, lathe([[0, 0], [0.07, 0], [0.09, 0.08], [0.05, 0.2], [0.015, 0.26]], 6.74, 0.66, -1.25));
  batch.add(glow, new CylinderGeometry(0.09, 0.13, 0.17, 24, 1, true).translate(6.74, 1.0, -1.25));
  // Light strip under the kitchen shelf.
  batch.box(glow, [2.24, 1.49, -5.96], [6.28, 1.5, -5.94]);
  // Bowl on the dining table, vase on the coffee table.
  batch.add(cream, lathe([[0, 0], [0.07, 0], [0.18, 0.08], [0.17, 0.08], [0.06, 0.015]], 5.05, 0.75, -3.85));
  batch.add(clay, lathe([[0, 0], [0.05, 0], [0.08, 0.1], [0.035, 0.2], [0.045, 0.24]], 2.35, 0.35, -2.1));
  // Plant pots.
  batch.add(cream, lathe([[0, 0], [0.16, 0], [0.21, 0.36], [0.19, 0.36], [0.18, 0.3], [0, 0.3]], 0.5, 0, -0.62));
  batch.into(group, true, false);

  const leaf = soft("#4f7345", 1.1, 0.7);
  const random = rng(5);
  const leaves = new InstancedMesh(leafShape(0.16, 0.42), leaf, 34);
  const twigs = new InstancedMesh(leafShape(0.05, 0.12), leaf, 26);
  const dummy = new Object3D();
  for (let i = 0; i < 34; i++) {
    dummy.position.set(0.5, 0.42 + random() * 0.75, -0.62);
    dummy.rotation.set(0, random() * 7, 0);
    dummy.rotateX(0.5 + random() * 0.75);
    dummy.translateY(0.1);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 26; i++) {
    dummy.position.set(2.35, 0.6, -2.1);
    dummy.rotation.set(0, random() * 7, 0);
    dummy.rotateX(0.1 + random() * 0.6);
    dummy.translateY(random() * 0.36);
    dummy.updateMatrix();
    twigs.setMatrixAt(i, dummy.matrix);
  }
  leaves.castShadow = true;
  group.add(leaves, twigs);
  const setLamps = (level: number) => glow.color.setRGB(0.75 + level * 1.6, 0.66 + level * 0.95, 0.5 + level * 0.3);
  return { group, setLamps };
}

function leafShape(width: number, length: number) {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.7, length * 0.45, 0, length);
  shape.quadraticCurveTo(-width * 0.7, length * 0.45, 0, 0);
  const geometry = new BufferGeometry();
  const points = shape.getPoints(4);
  const triangles: number[] = [];
  for (let i = 1; i < points.length - 1; i++) triangles.push(0, 0, 0, points[i].x, points[i].y, 0, points[i + 1].x, points[i + 1].y, 0);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(triangles), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/* ---------- Building ---------- */

export function buildHouse(textures: Textures) {
  const group = new Group();
  const brick = new MeshStandardMaterial({ map: textures.brick, bumpMap: textures.brickBump, bumpScale: 2.2, roughness: 0.92 });
  const darkBrick = new MeshStandardMaterial({ map: textures.brick, color: "#9a8580", roughness: 0.95 });
  const stone = new MeshStandardMaterial({ color: "#cdc3b2", roughness: 0.85 });
  const metal = new MeshStandardMaterial({ color: "#1b2326", roughness: 0.5 });
  const roof = new MeshStandardMaterial({ color: "#4b4744", roughness: 0.9 });
  const door = new MeshStandardMaterial({ color: "#1d3a4d", roughness: 0.45 });
  const wood = new MeshStandardMaterial({ map: textures.oak, roughness: 0.7 });
  const plant = new MeshStandardMaterial({ color: "#5d7a46", roughness: 0.9, side: DoubleSide });
  const batch = new Batch();

  // One wall with every opening cut out of it.
  const x0 = BAYS[0];
  const x1 = BAYS[4];
  const wall = new Shape([new Vector2(x0, 0), new Vector2(x1, 0), new Vector2(x1, ROOF + 0.9), new Vector2(x0, ROOF + 0.9)]);
  for (const flat of FLATS) {
    const cx = bayCentre(flat.column);
    const half = DOORS[flat.column] / 2;
    const y = GROUND + STOREY * (flat.floor - 1);
    wall.holes.push(new Path([new Vector2(cx - half, y), new Vector2(cx - half, y + OPENING.height), new Vector2(cx + half, y + OPENING.height), new Vector2(cx + half, y)]));
  }
  const arches: number[] = [];
  const span = (x1 - x0) / 6;
  for (let i = 0; i < 6; i++) {
    const cx = x0 + span * (i + 0.5);
    arches.push(cx);
    const hole = new Path();
    hole.moveTo(cx - 1.35, 0);
    hole.lineTo(cx - 1.35, 2.15);
    hole.absarc(cx, 2.15, 1.35, Math.PI, 0, true);
    hole.lineTo(cx + 1.35, 0);
    hole.lineTo(cx - 1.35, 0);
    wall.holes.push(hole);
  }
  const facade = new Mesh(new ExtrudeGeometry(wall, { depth: WALL, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -WALL), brick);
  facade.castShadow = facade.receiveShadow = true;
  group.add(facade);

  // Side and back walls, roof, parapet cap, bands of darker brick.
  batch.box(brick, [x0, 0, -12], [x0 + WALL, ROOF + 0.9, -WALL]);
  batch.box(brick, [x1 - WALL, 0, -12], [x1, ROOF + 0.9, -WALL]);
  batch.box(brick, [x0, 0, -12.4], [x1, ROOF + 0.9, -12]);
  batch.box(roof, [x0, ROOF, -12], [x1, ROOF + 0.2, -WALL]);
  batch.box(stone, [x0 - 0.12, ROOF + 0.9, -0.5], [x1 + 0.12, ROOF + 1.02, 0.12]);
  batch.box(stone, [x0 - 0.12, ROOF + 0.9, -12.5], [x0 + 0.5, ROOF + 1.02, -0.5]);
  batch.box(stone, [x1 - 0.5, ROOF + 0.9, -12.5], [x1 + 0.12, ROOF + 1.02, -0.5]);
  batch.box(darkBrick, [x0 - 0.05, ROOF + 0.42, 0], [x1 + 0.05, ROOF + 0.9, 0.07]);
  batch.box(stone, [x0 - 0.06, GROUND - 0.34, 0], [x1 + 0.06, GROUND - 0.16, 0.12]);
  batch.box(stone, [x0 - 0.04, 0, 0], [x0 + span * 0.5 - 1.35, 0.5, 0.05]);
  for (let i = 0; i < 6; i++) batch.box(stone, [arches[i] + 1.35, 0, 0], [i < 5 ? arches[i + 1] - 1.35 : x1 + 0.04, 0.5, 0.05]);
  // Chimneys.
  batch.box(darkBrick, [-7, ROOF, -7], [-6, ROOF + 2.2, -6.2]);
  batch.box(darkBrick, [4.6, ROOF, -8], [5.8, ROOF + 2.4, -7.2]);

  const glass = new MeshStandardMaterial({ color: "#9fb4c0", roughness: 0.05, metalness: 0.95, transparent: true, opacity: 0.3, depthWrite: false });
  const panes = new Batch();
  const frame = (cx: number, y: number, w: number, h: number, z: number, uprights: number) => {
    const t = 0.055;
    batch.box(metal, [cx - w / 2, y, z - 0.05], [cx + w / 2, y + t, z + 0.05]);
    batch.box(metal, [cx - w / 2, y + h - t, z - 0.05], [cx + w / 2, y + h, z + 0.05]);
    for (let i = 0; i <= uprights; i++) {
      const x = cx - w / 2 + (w * i) / uprights;
      const at = Math.min(cx + w / 2 - t, Math.max(cx - w / 2, x - t / 2));
      batch.box(metal, [at, y, z - 0.05], [at + t, y + h, z + 0.05]);
    }
  };

  const rooms: { id: string; material: MeshBasicMaterial }[] = [];
  const targets: Mesh[] = [];
  FLATS.forEach((flat, index) => {
    const cx = bayCentre(flat.column);
    const w = DOORS[flat.column];
    const y = GROUND + STOREY * (flat.floor - 1);
    const show = flat.id === SHOW_FLAT;

    const target = new Mesh(new PlaneGeometry(bayWidth(flat.column), STOREY));
    target.position.set((BAYS[flat.column] + BAYS[flat.column + 1]) / 2, y + STOREY / 2, 0.2);
    target.userData.id = flat.id;
    target.updateMatrixWorld();
    targets.push(target);

    // Lintel and sill.
    batch.box(darkBrick, [cx - w / 2 - 0.16, y + OPENING.height, 0], [cx + w / 2 + 0.16, y + OPENING.height + 0.26, 0.05]);
    if (!show) {
      frame(cx, y, w, OPENING.height, -0.2, flat.column === 1 ? 4 : 2);
      panes.box(glass, [cx - w / 2, y, -0.205], [cx + w / 2, y + OPENING.height, -0.195]);
      const material = new MeshBasicMaterial({ map: textures.glimpses[(index * 2 + flat.floor) % 3] });
      const back = new Mesh(new PlaneGeometry(w + 0.7, OPENING.height + 0.2), material);
      back.position.set(cx, y + OPENING.height / 2, -1.15);
      group.add(back);
      const plain = new MeshBasicMaterial();
      plain.color = material.color;
      const reveal = new Batch();
      reveal.box(plain, [cx - w / 2 - 0.35, y - 0.02, -1.15], [cx + w / 2 + 0.35, y, -WALL]);
      reveal.box(plain, [cx - w / 2 - 0.35, y + OPENING.height, -1.15], [cx + w / 2 + 0.35, y + OPENING.height + 0.05, -WALL]);
      reveal.box(plain, [cx - w / 2 - 0.4, y, -1.15], [cx - w / 2 - 0.35, y + OPENING.height, -WALL]);
      reveal.box(plain, [cx + w / 2 + 0.35, y, -1.15], [cx + w / 2 + 0.4, y + OPENING.height, -WALL]);
      reveal.into(group, false, false);
      rooms.push({ id: flat.id, material });
    }

    const deep = flat.column === 1 || flat.column === 2;
    const reach = deep ? 1.55 : 0.12;
    const side = w / 2 + (deep ? 0.35 : 0.1);
    if (deep) {
      batch.box(stone, [cx - side, y - 0.2, 0], [cx + side, y - 0.02, reach]);
      if (show) batch.box(wood, [cx - side + 0.06, y - 0.02, 0.01], [cx + side - 0.06, y, reach - 0.06]);
    }
    const bars = Math.round((side * 2) / 0.115);
    for (let i = 0; i <= bars; i++) {
      const x = cx - side + 0.02 + ((side * 2 - 0.04) * i) / bars;
      batch.box(metal, [x - 0.008, y - 0.02, reach - 0.05], [x + 0.008, y + 1.02, reach - 0.034]);
    }
    batch.box(metal, [cx - side, y + 1.02, reach - 0.07], [cx + side, y + 1.06, reach - 0.02]);
    if (deep) {
      for (const x of [cx - side + 0.012, cx + side - 0.028]) {
        for (let z = 0.08; z < reach - 0.06; z += 0.115) batch.box(metal, [x, y - 0.02, z], [x + 0.016, y + 1.02, z + 0.016]);
        batch.box(metal, [x - 0.012, y + 1.02, 0], [x + 0.028, y + 1.06, reach - 0.02]);
      }
    }
  });

  // Balcony of the show apartment: planters on the left, a bench on the right.
  const by = FLAT_ORIGIN[1];
  const random = rng(77);
  const blades: BufferGeometry[] = [];
  for (const [bx0, bx1] of [[0.98, 1.95], [5.15, 6.05]]) {
    batch.box(metal, [bx0, by, 1.02], [bx1, by + 0.42, 1.36]);
    for (let i = 0; i < 90; i++) {
      blades.push(
        leafShape(0.05, 0.3 + random() * 0.34)
          .rotateX((random() - 0.5) * 0.9)
          .rotateY(random() * 6)
          .rotateZ((random() - 0.5) * 0.9)
          .translate(bx0 + 0.06 + random() * (bx1 - bx0 - 0.12), by + 0.4, 1.08 + random() * 0.22),
      );
    }
  }
  const greenery = new Mesh(mergeGeometries(blades), plant);
  greenery.castShadow = true;
  group.add(greenery);

  // Street level: shop windows and the entrance in the fourth arch.
  const shopMaterial = new MeshBasicMaterial({ map: textures.glimpses[1] });
  arches.forEach((cx, i) => {
    if (i === 3) {
      batch.box(door, [cx - 1.35, 0, -0.34], [cx + 1.35, 3.5, -0.28]);
      for (const s of [-1, 1]) {
        batch.box(wood, [cx + (s < 0 ? -1.16 : 0.08), 0.3, -0.28], [cx + (s < 0 ? -0.08 : 1.16), 2.05, -0.25]);
        batch.box(metal, [cx + s * 0.05 - 0.015, 0.95, -0.26], [cx + s * 0.05 + 0.015, 1.35, -0.19]);
      }
      batch.box(stone, [cx - 1.5, 0, -0.2], [cx + 1.5, 0.1, 0.5]);
      return;
    }
    const back = new Mesh(new PlaneGeometry(3.4, 3.6), shopMaterial);
    back.position.set(cx, 1.8, -1.6);
    group.add(back);
    batch.box(wood, [cx - 1.6, 0.02, -1.6], [cx + 1.6, 0.04, -WALL]);
    batch.box(metal, [cx - 1.35, 0, -0.26], [cx + 1.35, 0.45, -0.18]);
    batch.box(metal, [cx - 1.35, 2.12, -0.25], [cx + 1.35, 2.18, -0.17]);
    batch.box(metal, [cx - 0.03, 0.45, -0.25], [cx + 0.03, 3.5, -0.17]);
    panes.box(glass, [cx - 1.35, 0.45, -0.215], [cx + 1.35, 3.5, -0.21]);
  });

  const plate = new Mesh(new PlaneGeometry(0.72, 0.45), new MeshStandardMaterial({ map: plateTexture(), roughness: 0.3 }));
  plate.position.set(arches[3] - 1.9, 2.25, 0.04);
  group.add(plate);

  // Sliding doors of the show apartment. The outer two stay put, the middle two slide behind them.
  const leaves: Mesh[] = [];
  const leafWidth = DOORS[2] / 4;
  for (let i = 0; i < 4; i++) {
    const parts = new Batch();
    const holder = new Group();
    const w = leafWidth;
    const h = OPENING.height;
    const z = i === 0 || i === 3 ? -0.14 : -0.22;
    parts.box(metal, [-w / 2, 0, -0.03], [w / 2, 0.06, 0.03]);
    parts.box(metal, [-w / 2, h - 0.06, -0.03], [w / 2, h, 0.03]);
    parts.box(metal, [-w / 2, 0, -0.03], [-w / 2 + 0.05, h, 0.03]);
    parts.box(metal, [w / 2 - 0.05, 0, -0.03], [w / 2, h, 0.03]);
    parts.into(holder, false, true);
    holder.add(new Mesh(new PlaneGeometry(w, h).translate(0, h / 2, 0), glass));
    holder.position.set(3.5 - DOORS[2] / 2 + w * (i + 0.5), by, z);
    holder.userData.home = holder.position.x;
    group.add(holder);
    leaves.push(holder as unknown as Mesh);
  }
  const setDoors = (open: number) => {
    leaves[1].position.x = leaves[1].userData.home - open * (leafWidth - 0.06);
    leaves[2].position.x = leaves[2].userData.home + open * (leafWidth - 0.06);
  };

  batch.into(group);
  panes.into(group, false, false);

  // Frame around the apartment picked in the list.
  const marker = new Group();
  const mark = new MeshBasicMaterial({ color: "#ffd84a", toneMapped: false });
  const bars = [0, 1, 2, 3].map(() => new Mesh(new BoxGeometry(1, 1, 0.08), mark));
  marker.add(...bars);
  marker.visible = false;
  group.add(marker);
  const setMarker = (id: string | null) => {
    const flat = FLATS.find((item) => item.id === id);
    marker.visible = Boolean(flat);
    if (!flat) return;
    const w = DOORS[flat.column] + 0.5;
    const h = OPENING.height + 0.44;
    const t = 0.13;
    marker.position.set(bayCentre(flat.column), GROUND + STOREY * (flat.floor - 1) + OPENING.height / 2, flat.column === 1 || flat.column === 2 ? 1.62 : 0.2);
    bars[0].position.y = h / 2;
    bars[1].position.y = -h / 2;
    bars[2].position.x = -w / 2;
    bars[3].position.x = w / 2;
    bars[0].scale.set(w + t, t, 1);
    bars[1].scale.set(w + t, t, 1);
    bars[2].scale.set(t, h, 1);
    bars[3].scale.set(t, h, 1);
  };

  return { group, glass, rooms, shopMaterial, targets, setDoors, setMarker };
}

/* ---------- Street ---------- */

export function buildStreet(textures: Textures, detail: number) {
  const group = new Group();
  const batch = new Batch();
  const paving = new MeshStandardMaterial({ map: textures.paving, roughness: 0.95 });
  const asphalt = new MeshStandardMaterial({ map: textures.asphalt, roughness: 0.9 });
  const grass = new MeshStandardMaterial({ map: textures.grass, roughness: 1 });
  const kerb = new MeshStandardMaterial({ color: "#a39c90", roughness: 0.9 });
  const metal = new MeshStandardMaterial({ color: "#20282b", roughness: 0.5 });
  const wood = new MeshStandardMaterial({ map: textures.oak, roughness: 0.8 });
  const paint = new MeshStandardMaterial({ color: "#cfcac0", roughness: 0.9 });
  const far = 160;
  batch.box(paving, [-far, -0.3, -14], [far, 0, 4.1]);
  batch.box(grass, [-far, -0.3, 4.1], [far, 0.03, 6]);
  batch.box(kerb, [-far, -0.3, 6], [far, 0.05, 6.18]);
  batch.box(asphalt, [-far, -0.3, 6.18], [far, -0.09, 13]);
  batch.box(kerb, [-far, -0.3, 13], [far, 0.05, 13.18]);
  batch.box(grass, [-far, -0.3, 13.18], [far, 0.03, 15]);
  batch.box(paving, [-far, -0.3, 15], [far, 0, 18.4]);
  batch.box(grass, [-far, -0.3, 18.4], [far, -0.02, 220]);
  batch.box(grass, [-far, -0.3, -220], [far, -0.04, -14]);
  // Paving in front of the entrance instead of the green strip.
  batch.box(paving, [-1.5, -0.2, 4.1], [5.5, 0.045, 6]);
  for (let x = -90; x < 90; x += 6) batch.box(paint, [x, -0.1, 9.5], [x + 3, -0.083, 9.64]);
  for (const x of [-8.5, 8.5]) {
    batch.box(wood, [x - 0.9, 0.42, 3.1], [x + 0.9, 0.47, 3.5]);
    batch.box(wood, [x - 0.9, 0.6, 3.5], [x + 0.9, 0.86, 3.54]);
    for (const s of [-0.7, 0.7]) batch.box(metal, [x + s - 0.03, 0, 3.12], [x + s + 0.03, 0.6, 3.54]);
  }

  // Street lamps with a halo and a pool of light.
  const spot = spotTexture();
  const bulb = new MeshBasicMaterial({ color: "#fff" });
  const pool = new MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false, blending: 2, color: "#ffb765", fog: false });
  const pools: BufferGeometry[] = [];
  for (const [x, z] of [[-11.5, 5], [11.5, 5], [-31, 5], [31, 5], [-20.5, 14.1], [20.5, 14.1]]) {
    batch.tube(metal, x, 0, 4.4, z, 0.07, 0.045);
    batch.tube(metal, x, 4.78, 4.84, z, 0.26, 0.05);
    batch.add(bulb, new CylinderGeometry(0.2, 0.13, 0.36, 16).translate(x, 4.6, z));
    pools.push(new PlaneGeometry(11, 11).rotateX(-Math.PI / 2).translate(x, 0.075, z));
    pools.push(new PlaneGeometry(2.4, 2.4).translate(x, 4.6, z + 0.25));
  }
  // Warm wash on the pavement from the shop windows and the entrance.
  for (const x of [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5]) pools.push(new PlaneGeometry(4.6, 5).rotateX(-Math.PI / 2).translate(x, 0.07, 1.2));
  const poolMesh = new Mesh(mergeGeometries(pools), pool);
  poolMesh.renderOrder = 2;
  group.add(poolMesh);
  batch.into(group);

  // Neighbouring houses and the city beyond.
  const random = rng(21);
  const cityMaterials = ["#c4b8a6", "#ab978a", "#a9b0ab", "#cdc6ba"].map(
    (color) =>
      new MeshLambertMaterial({ color, map: textures.windows, emissiveMap: textures.windowsLit, emissive: new Color("#e8b98a"), emissiveIntensity: 0 }),
  );
  const cityRoof = new MeshLambertMaterial({ color: "#5b534e" });
  const city = new Batch();
  const house = (x: number, z: number, w: number, d: number, h: number) => {
    city.box(cityMaterials[Math.floor(random() * 4)], [x - w / 2, 0, z - d / 2], [x + w / 2, h, z + d / 2]);
    city.box(cityRoof, [x - w / 2 - 0.2, h, z - d / 2 - 0.2], [x + w / 2 + 0.2, h + 0.4, z + d / 2 + 0.2]);
  };
  for (const side of [-1, 1]) {
    let x = 17.5;
    for (let i = 0; i < 7; i++) {
      const w = 12 + random() * 7;
      house(side * (x + w / 2), -7, w, 12 + random() * 2, 9.6 + Math.floor(random() * 3) * 3.2);
      x += w + (i % 2) * 5;
    }
  }
  for (let i = 0; i < 46; i++) {
    const angle = (i / 46) * Math.PI * 2;
    const distance = 105 + random() * 70;
    const tall = random() > 0.72;
    const x = Math.sin(angle) * distance * 1.15;
    const z = Math.cos(angle) * distance;
    house(x, z, tall ? 14 : 18 + random() * 20, 14, tall ? 38 + random() * 48 : 12 + random() * 14);
  }
  city.into(group, false, false);

  const trees = buildTrees(detail, random);
  group.add(trees.group);

  const setEvening = (e: number) => {
    const on = Math.min(1, Math.max(0, (e - 0.35) / 0.4));
    pool.opacity = on * 0.62;
    poolMesh.visible = on > 0;
    bulb.color.setRGB(0.8 + on * 1.8, 0.78 + on * 1.05, 0.72 + on * 0.35);
    for (const material of cityMaterials) material.emissiveIntensity = on * 1.15;
  };
  return { group, setEvening, wind: trees.wind };
}

/** Poplars: a trunk, a dark core and a cloud of leaves that follow the tall, narrow crown. */
function buildTrees(detail: number, random: () => number) {
  const group = new Group();
  const spots: [number, number, number][] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      spots.push([side * (14.6 + i * 5.2), 5.05, 14.4 + random() * 2.2]);
      if (i > 0 || side > 0) spots.push([side * (17.5 + i * 5.6), 14.1, 13.6 + random() * 2.4]);
    }
  }
  // The park across the street.
  for (let i = 0; i < 26; i++) {
    const x = (random() - 0.5) * 110;
    spots.push([x, (Math.abs(x) < 16 ? 52 : 34) + random() * 30, 11 + random() * 6]);
  }

  const bark = new MeshLambertMaterial({ color: "#5b5044" });
  const core = new MeshLambertMaterial({ color: "#28351c" });
  const batch = new Batch();
  const near = Math.round(3400 * detail);
  const distant = Math.round(700 * detail);
  const material = new MeshLambertMaterial({ side: DoubleSide });
  const wind = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = `uniform float uWind;\n${shader.vertexShader}`.replace(
      "#include <project_vertex>",
      `#ifdef USE_INSTANCING
        vec3 root = instanceMatrix[3].xyz;
        float sway = sin(uWind * 1.1 + root.x * 0.7 + root.z * 0.4) * 0.012 * root.y;
        transformed.xy += vec2(sin(uWind * 3.1 + root.y * 5.0 + root.x * 3.0) * 0.07);
      #endif
      #include <project_vertex>
      #ifdef USE_INSTANCING
        mvPosition.xyz += (viewMatrix * vec4(sway, 0.0, sway * 0.5, 0.0)).xyz;
        gl_Position = projectionMatrix * mvPosition;
      #endif`,
    );
  };
  const size = 0.2 / Math.sqrt(detail);
  // A leaf is a single kite of two triangles.
  const kite = new BufferGeometry();
  const [kw, kh] = [size * 0.5, size * 0.62];
  kite.setAttribute("position", new BufferAttribute(new Float32Array([0, -kh, 0, kw, 0, 0, 0, kh, 0, 0, -kh, 0, 0, kh, 0, -kw, 0, 0]), 3));
  kite.computeVertexNormals();
  const leaves = new InstancedMesh(kite, material, spots.reduce((sum, [, z]) => sum + (z > 20 ? distant : near), 0));
  const dummy = new Object3D();
  const tint = new Color();
  let n = 0;
  for (const [x, z, height] of spots) {
    const base = 1.7;
    const crown = height - base;
    const girth = 1.15 + random() * 0.3;
    // Narrow foot, widest at a third, long taper to the tip.
    const radius = (t: number) => girth * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75) * (1 - t * 0.35);
    batch.tube(bark, x, 0, height * 0.6, z, 0.2, 0.06);
    const profile = Array.from({ length: 9 }, (_, i) => new Vector2(radius(0.02 + (i / 8) * 0.96) * 0.7, base + 0.2 + (crown - 0.4) * (i / 8)));
    batch.add(core, new LatheGeometry(profile, 9).translate(x, 0, z));
    const hue = random() * 0.02;
    for (let i = 0; i < (z > 20 ? distant : near); i++) {
      const t = 0.015 + random() * 0.98;
      const a = random() * Math.PI * 2;
      const lump = 1 + 0.2 * Math.sin(a * 3 + t * 19 + x) + 0.1 * Math.sin(a * 7 - t * 31);
      const r = radius(t) * lump * (0.68 + random() * 0.42);
      dummy.position.set(x + Math.cos(a) * r, base + t * crown, z + Math.sin(a) * r);
      dummy.rotation.set((random() - 0.7) * 1.1, Math.PI / 2 - a + (random() - 0.5) * 1.5, (random() - 0.5) * 0.9, "YXZ");
      dummy.scale.setScalar((z > 20 ? 2 : 1) * (0.75 + random() * 0.6));
      dummy.updateMatrix();
      leaves.setMatrixAt(n, dummy.matrix);
      const inner = r / (radius(t) + 0.001);
      leaves.setColorAt(n, tint.setHSL(0.2 + hue + random() * 0.045, 0.3 + random() * 0.14, 0.07 + inner * 0.075 + random() * 0.075));
      n++;
    }
  }
  leaves.castShadow = leaves.receiveShadow = true;
  leaves.frustumCulled = false;
  group.add(leaves);
  batch.into(group);
  return { group, wind };
}
