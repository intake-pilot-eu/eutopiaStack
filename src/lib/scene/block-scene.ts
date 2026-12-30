import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { voxels, type Shape } from "./shapes";

/**
 * One set of blocks for the whole page. The opening uses a loose cloud, our logo as three stacked
 * plates, and a wall that works as a screen (`update`). While the plates are glass (HeroScene3D.tsx),
 * only a few blocks stay on them as metal nodes. Further down, the same blocks build a
 * picture beside each section title (`updateShape`).
 */
export type SceneState = {
  /** 0 to 1, from the loose cloud to the finished logo. */
  build: number;
  /** 0 when the plates are made of blocks, 1 when they are glass. */
  glass: number;
  /** 0 to 1, how far the three plates are pulled apart. */
  explode: number;
  /** 0 to 1, from the logo to the wall. */
  wall: number;
  /** 0 to 3, how many times the wall has turned over to the next project. */
  flip: number;
  /** 0 to 1, the blocks leave past the viewer. */
  exit: number;
  /** -1 left, 1 right. Only used on wide screens. */
  side: number;
  /** Pointer position from -1 to 1, or null when there is none. */
  pointer: { x: number; y: number } | null;
  still: boolean;
};

/** Where on the screen a picture goes, in pixels. */
export type Slot = { shape: Shape; x: number; y: number; size: number };
export type LayerPoint = { x: number; y: number };
/** Where the plates stand, for everything that has to line up with them. */
export type StackPose = { x: number; y: number; scale: number; gap: number; turn: Quaternion };

export const VIEW = 20; // world units that fit in the height of the screen
export const FOV = 28;
export const DISTANCE = VIEW / 2 / Math.tan(MathUtils.degToRad(FOV / 2));
const THICKNESS = 0.7;
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
/** Shared progress turned into each block's own progress, so that they move one after another. */
const stagger = (progress: number, delay: number, spread: number) => clamp(progress * (1 + spread) - delay * spread);

/** The same "random" layout on every visit. */
function randomizer(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Blocks that stay on each glass plate, as positions from 0 to 1. */
const NODES = [
  [
    [0.2, 0.2],
    [0.34, 0.2],
    [0.2, 0.34],
    [0.76, 0.2],
    [0.76, 0.48],
    [0.34, 0.76],
    [0.62, 0.76],
  ],
  [
    [0.48, 0.48],
    [0.62, 0.48],
    [0.48, 0.62],
    [0.2, 0.62],
    [0.76, 0.2],
    [0.76, 0.76],
  ],
  [
    [0.2, 0.2],
    [0.2, 0.48],
    [0.2, 0.76],
    [0.48, 0.2],
    [0.48, 0.76],
    [0.76, 0.48],
  ],
];

/** Colours of the plain wall: the outline of a web page, drawn with blocks. */
function pageColour(x: number, y: number) {
  if (y < 0.14) return x < 0.18 ? "#10b981" : x > 0.7 ? "#0b1220" : "#f8fafc";
  if (y < 0.62) {
    if (x > 0.55) return "#60a5fa";
    if (y > 0.2 && y < 0.42 && x > 0.05 && x < 0.45) return "#0b1220";
    if (y >= 0.5 && x > 0.05 && x < 0.22) return "#10b981";
    return "#f8fafc";
  }
  if (y > 0.7) return x % 0.34 < 0.27 ? "#bfdbfe" : "#f8fafc";
  return "#f8fafc";
}

export function createBlocks(camera: PerspectiveCamera, { small, anisotropy }: { small: boolean; anisotropy: number }) {
  const side = small ? 6 : 8;
  const count = side * side * 3;
  const cols = small ? 13 : 18;
  const rows = small ? 7 : 10;

  const uniforms = {
    uTop: { value: new Texture() },
    uBottom: { value: new Texture() },
    uTopOn: { value: 0 },
    uBottomOn: { value: 0 },
    uGrid: { value: [cols, rows] },
  };
  const material = new MeshStandardMaterial({ metalness: 0.35, roughness: 0.3 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec2 aCell;\nvarying vec2 vCell;\nvarying vec3 vLocal;\nvarying float vFace;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCell = aCell;\nvLocal = position;\nvFace = normal.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uTop;\nuniform sampler2D uBottom;\nuniform float uTopOn;\nuniform float uBottomOn;\nuniform vec2 uGrid;\nvarying vec2 vCell;\nvarying vec3 vLocal;\nvarying float vFace;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 screenUv = (vCell + vec2(vLocal.x, vFace > 0.0 ? -vLocal.z : vLocal.z) + 0.5) / uGrid;
        vec3 screen = vFace > 0.0 ? texture2D(uTop, screenUv).rgb : texture2D(uBottom, screenUv).rgb;
        float face = smoothstep(0.35, 0.7, abs(vFace));
        float screenOn = vCell.x < 0.0 ? 0.0 : face * (vFace > 0.0 ? uTopOn : uBottomOn);
        // Edges turn neutral, so the colours of the plain wall don't frame the screen.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62), vCell.x < 0.0 ? 0.0 : uTopOn * (1.0 - face));
        diffuseColor.rgb = mix(diffuseColor.rgb, screen * 0.3, screenOn);`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += screen * screenOn * 0.72;")
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n// Matte, so that studio light doesn't wash out dark screens.\nroughnessFactor = mix(roughnessFactor, 1.0, screenOn);",
      )
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - screenOn;");
  };

  const geometry = new RoundedBoxGeometry(0.97, THICKNESS, 0.97, 3, 0.07);
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = !small;

  // Where every block belongs in each shape.
  const random = randomizer(71);
  const cells = new Float32Array(count * 2);
  const blocks = Array.from({ length: count }, (_, i) => {
    const layer = Math.floor(i / (side * side));
    const col = i % side;
    const row = Math.floor((i % (side * side)) / side);
    // A shuffled wall position, so that every plate contributes to all of the page.
    const slot = (i * (small ? 41 : 83)) % count;
    const inWall = slot < cols * rows;
    const wallCol = slot % cols;
    const wallRow = Math.floor(slot / cols);
    cells.set(inWall ? [wallCol, rows - 1 - wallRow] : [-1, -1], i * 2);
    const angle = random() * Math.PI * 2;
    const reach = 11 + random() * 13;
    const debris = random() * Math.PI * 2;
    const cell = (value: number) => Math.round(value * (side - 1));
    return {
      layer,
      node: NODES[layer].some(([x, y]) => cell(x) === col && cell(y) === row),
      stack: new Vector3(col - (side - 1) / 2, 1 - layer, row - (side - 1) / 2),
      wall: inWall
        ? new Vector3(wallCol - (cols - 1) / 2, (rows - 1) / 2 - wallRow, 0)
        : new Vector3(Math.cos(debris) * cols * 0.58, Math.sin(debris) * rows * 0.72, 1 + random() * 4),
      cloud: new Vector3(Math.cos(angle) * reach * 1.25, Math.sin(angle) * reach * 0.8, -14 + random() * 40),
      out: new Vector3((random() - 0.5) * 46, (random() - 0.5) * 30, DISTANCE + 4 + random() * 10),
      turn: new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 1 + random() * 5),
      inWall,
      delayBuild: clamp((2 - layer + (col + row) / (side * 2) + random() * 0.6) / 3.4),
      delayWall: random(),
      delayFlip: inWall ? clamp((wallCol / cols + wallRow / rows) / 2 + random() * 0.08) : random(),
      bulge: 3 + random() * 7,
      wallColour: new Color(inWall ? pageColour((wallCol + 0.5) / cols, (wallRow + 0.5) / rows) : random() > 0.5 ? "#60a5fa" : "#10b981"),
      lift: 0,
      // The last drawn state, and where it stood when the current picture began.
      at: new Vector3(),
      facing: new Quaternion(),
      size: 0,
      tone: new Color(),
      fromAt: new Vector3(),
      fromFacing: new Quaternion(),
      fromSize: 0,
      fromTone: new Color(),
      orbit: random() * Math.PI * 2,
    };
  });
  geometry.setAttribute("aCell", new InstancedBufferAttribute(cells, 2));

  let layerColours = [new Color(), new Color(), new Color()];
  function setTheme(theme: string) {
    const dark = theme !== "light";
    layerColours = [new Color(dark ? "#3b82f6" : "#2563eb"), new Color(dark ? "#e8eef8" : "#172136"), new Color("#10b981")];
    material.metalness = dark ? 0.55 : 0.3;
    material.roughness = dark ? 0.26 : 0.36;
  }
  setTheme("dark");
  const inks: Record<string, Color> = {
    L: new Color("#93c5fd"),
    G: new Color("#10b981"),
    Y: new Color("#fbbf24"),
    R: new Color("#c2543a"),
    K: new Color("#0b1220"),
  };
  const pictures = new Map<string, ReturnType<typeof voxels>>();

  const loader = new TextureLoader();
  let textures: Texture[] = [];
  let request = 0;
  /** The next screens replace the old ones only when all of them are ready. */
  function setScreens(urls: string[]) {
    const mine = ++request;
    Promise.all(urls.map((url) => loader.loadAsync(url)))
      .then((next) => {
        if (mine !== request) return next.forEach((texture) => texture.dispose());
        next.forEach((texture) => {
          texture.colorSpace = SRGBColorSpace;
          texture.anisotropy = Math.min(8, anisotropy);
        });
        textures.forEach((texture) => texture.dispose());
        textures = next;
      })
      .catch(() => undefined);
  }

  let width = 0;
  let height = 0;
  function resize(w: number, h: number) {
    if (w === width && h === height) return;
    width = w;
    height = h;
  }

  const position = new Vector3();
  const wallPosition = new Vector3();
  const normal = new Vector3();
  const centre = new Vector3();
  const scale = new Vector3();
  const matrix = new Matrix4();
  const colour = new Color();
  const quaternion = new Quaternion();
  const stackTurn = new Quaternion();
  const wallTurn = new Quaternion();
  const wallBase = new Quaternion();
  const sway = new Quaternion();
  const part = new Quaternion();
  const point = { x: 0, y: 0, strength: 0 };
  let spin = 0;
  const pose: StackPose = { x: 0, y: 0, scale: 1, gap: 1, turn: new Quaternion() };
  const layerPoints: LayerPoint[] = [0, 1, 2].map(() => ({ x: 0, y: 0 }));

  // The pointer eases in and out, so blocks never jump.
  function followPointer(pointer: SceneState["pointer"], delta: number) {
    const follow = 1 - Math.exp(-delta * 7);
    point.strength += ((pointer ? 1 : 0) - point.strength) * follow;
    if (pointer) {
      point.x += (pointer.x - point.x) * follow;
      point.y += (pointer.y - point.y) * follow;
    }
    return follow;
  }

  function place(i: number, size: number) {
    const block = blocks[i];
    block.at.copy(position);
    block.facing.copy(quaternion);
    block.size = size;
    block.tone.copy(colour);
    matrix.compose(position, quaternion, scale.setScalar(size));
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, colour);
  }

  function commit() {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  let current = "";
  let morph = 0;

  /** Builds the picture for a section. Blocks travel there from wherever they were last. */
  function updateShape({ shape, x, y, size }: Slot, pointer: SceneState["pointer"], still: boolean, delta: number) {
    const follow = followPointer(pointer, delta);
    if (!still) spin += delta;
    if (shape !== current) {
      current = shape;
      morph = 0;
      for (const block of blocks) {
        block.fromAt.copy(block.at);
        block.fromFacing.copy(block.facing);
        block.fromSize = block.size;
        block.fromTone.copy(block.tone);
      }
    }
    morph = Math.min(1, morph + delta / 1.7);
    uniforms.uTopOn.value = uniforms.uBottomOn.value = 0;

    const viewWidth = VIEW * camera.aspect;
    const unit = VIEW / height;
    const centreX = (x / width - 0.5) * viewWidth;
    const centreY = (0.5 - y / height) * VIEW;
    const drift = Math.sin(spin * 0.5);
    const pointerX = (point.x * viewWidth) / 2;
    const pointerY = (point.y * VIEW) / 2;
    const isLogo = shape === "logo";
    if (!isLogo && !pictures.has(shape)) pictures.set(shape, voxels(shape, count));
    const picture = isLogo ? undefined : pictures.get(shape);
    const reach = isLogo ? side * 1.42 : picture!.reach * 1.12;
    const cell = (size * unit) / reach;

    if (isLogo) stackTurn.setFromAxisAngle(X, 0.56).multiply(part.setFromAxisAngle(Y, Math.PI / 4 + drift * 0.16));
    else stackTurn.setFromAxisAngle(X, 0.2).multiply(part.setFromAxisAngle(Y, -0.5 + drift * 0.22));
    sway.setFromAxisAngle(Y, point.x * 0.3 * point.strength).multiply(part.setFromAxisAngle(X, -point.y * 0.2 * point.strength));
    stackTurn.premultiply(sway);
    // Pictures use the flat side of each block as the front.
    wallTurn.copy(stackTurn).multiply(part.setFromAxisAngle(X, Math.PI / 2));

    for (let i = 0; i < count; i++) {
      const block = blocks[i];
      let target = cell;
      if (isLogo) {
        position
          .set(block.stack.x * 1.03, block.stack.y * side * 0.29, block.stack.z * 1.03)
          .multiplyScalar(cell)
          .applyQuaternion(stackTurn);
        quaternion.copy(stackTurn);
        colour.copy(layerColours[block.layer]);
      } else {
        const voxel = picture!.list[(i * (small ? 41 : 83)) % count];
        if (voxel) {
          position.set(voxel.x, voxel.y, voxel.z * 0.74).multiplyScalar(cell);
          if (shape === "gear") position.applyAxisAngle(wallPosition.set(0, 0, 1), spin * 0.25);
          position.applyQuaternion(stackTurn);
          quaternion.copy(wallTurn);
          if (shape === "gear")
            quaternion
              .copy(stackTurn)
              .multiply(part.setFromAxisAngle(wallPosition.set(0, 0, 1), spin * 0.25))
              .multiply(part.setFromAxisAngle(X, Math.PI / 2));
          colour.copy(voxel.ink === "B" ? layerColours[0] : voxel.ink === "W" ? layerColours[1] : inks[voxel.ink]);
        } else {
          // Spare blocks circle the picture. Most of them stay hidden.
          const angle = block.orbit + spin * 0.2;
          position.set(Math.cos(angle) * reach * 0.62, Math.sin(angle) * reach * 0.5, Math.sin(angle * 2 + i) * 2).multiplyScalar(cell);
          quaternion.copy(block.turn).premultiply(part.setFromAxisAngle(Y, spin * 0.6));
          target = block.delayWall < 0.16 ? cell * 0.42 : 0.0001;
          colour.copy(i % 2 ? layerColours[0] : inks.G);
        }
      }
      position.x += centreX;
      position.y += centreY;

      const near = 1 - Math.hypot(position.x - pointerX, position.y - pointerY) / 3;
      block.lift += ((near > 0 ? near * near * point.strength * 1.6 : 0) - block.lift) * follow;
      position.addScaledVector(normal.copy(isLogo ? Y : wallPosition.set(0, 0, 1)).applyQuaternion(stackTurn), block.lift);

      if (morph < 1) {
        const t = ease(stagger(morph, block.delayWall, 0.6));
        position.lerpVectors(block.fromAt, position, t);
        // The way there runs behind the page, so blocks never pass in front of the picture.
        position.z -= Math.sin(t * Math.PI) * block.bulge;
        quaternion.slerpQuaternions(block.fromFacing, quaternion, t);
        target = MathUtils.lerp(block.fromSize, target, t);
        colour.lerpColors(block.fromTone, colour, t);
      }
      place(i, target);
    }
    commit();
  }

  function update(state: SceneState, delta: number) {
    current = "";
    const viewWidth = VIEW * camera.aspect;
    const wide = camera.aspect > 1.05;
    const follow = followPointer(state.pointer, delta);
    if (!state.still) spin += delta;
    const drift = Math.sin(spin * 0.45) * 0.16;

    const explode = ease(state.explode);
    const wallProgress = state.wall;
    const wallEase = ease(wallProgress);

    const stackScale = wide
      ? Math.min((viewWidth * 0.37) / (side * 1.42), (VIEW * 0.62) / (side * 1.32))
      : Math.min((viewWidth * 0.74) / (side * 1.42), (VIEW * 0.36) / (side * 1.3));
    const wallScale = wide
      ? Math.min((viewWidth * 0.53) / cols, (VIEW * 0.68) / rows)
      : Math.min((viewWidth * 0.9) / cols, (VIEW * 0.42) / rows);
    const stackSize = MathUtils.lerp(stackScale, stackScale * (wide ? 0.82 : 0.8), explode);
    const gap = MathUtils.lerp(side * 0.29, side * 0.55, explode);

    stackTurn.setFromAxisAngle(X, 0.56).multiply(part.setFromAxisAngle(Y, Math.PI / 4 + drift + explode * 0.35));
    wallBase.setFromAxisAngle(Y, wide ? -0.3 + drift * 0.35 : drift * 0.5);
    sway.setFromAxisAngle(Y, point.x * 0.16 * point.strength).multiply(part.setFromAxisAngle(X, -point.y * 0.1 * point.strength));

    centre.set(wide ? state.side * viewWidth * 0.235 : 0, wide ? 0.2 : VIEW * 0.17, 0);
    const wallX = wide ? viewWidth * 0.185 : 0;
    const wallY = wide ? 0 : VIEW * 0.15;

    const turnIndex = Math.min(2, Math.floor(state.flip));
    const ready = textures.length === 3 && wallProgress > 0.98;
    // Even turns show the top face, odd turns the bottom one. The hidden face carries the next project.
    if (textures.length === 3) {
      uniforms.uBottom.value = textures[turnIndex === 2 ? 2 : 0];
      uniforms.uTop.value = textures[1];
    }
    uniforms.uBottomOn.value = ready ? 1 : 0;
    uniforms.uTopOn.value = ready && turnIndex > 0 ? 1 : 0;

    const pointerX = (point.x * viewWidth) / 2;
    const pointerY = (point.y * VIEW) / 2;

    for (let i = 0; i < count; i++) {
      const block = blocks[i];
      const spread = 1.03 + explode * 0.12;

      // Logo
      const solid = state.glass > 0 ? ease(stagger(1 - state.glass, block.delayWall, 0.5)) : 1;
      const raised = block.node ? (1 - solid) * 0.56 : 0;
      position
        .set(block.stack.x * spread, block.stack.y * gap + raised, block.stack.z * spread)
        .multiplyScalar(stackSize)
        .applyQuaternion(stackTurn);
      quaternion.copy(stackTurn);
      let size = stackSize * (block.node ? MathUtils.lerp(0.86, 1, solid) : Math.max(0.0001, solid));
      colour.copy(layerColours[block.layer]);
      let centreX = centre.x;
      let centreY = centre.y;

      // Loose cloud to logo
      if (state.build < 1) {
        const t = easeOut(stagger(state.build, block.delayBuild, 1.1));
        position.lerpVectors(block.cloud, position, t);
        centreX *= t;
        centreY *= t;
        quaternion.slerpQuaternions(block.turn, stackTurn, t);
      }

      // Logo to wall
      if (wallProgress > 0) {
        const t = ease(stagger(wallProgress, block.delayWall, 0.7));
        const turns = state.flip > 0 ? Math.floor(state.flip) + ease(stagger(state.flip % 1, block.delayFlip, 1.3)) : 0;
        wallPosition.copy(block.wall).multiplyScalar(wallScale).applyQuaternion(wallBase);
        if (!block.inWall) wallPosition.y += Math.sin(spin * 0.8 + i) * 0.25;
        wallTurn.copy(wallBase).multiply(part.setFromAxisAngle(X, Math.PI / 2 + (block.inWall ? turns * Math.PI : spin * 0.4 + i)));
        const lifted = Math.sin((turns % 1) * Math.PI) * 1.6;
        wallPosition.z += lifted;
        position.lerp(wallPosition, t);
        position.z += Math.sin(t * Math.PI) * block.bulge;
        centreX = MathUtils.lerp(centreX, wallX, t);
        centreY = MathUtils.lerp(centreY, wallY, t);
        quaternion.slerp(wallTurn, t);
        size = MathUtils.lerp(size, wallScale * (block.inWall ? 1 : 0.55), t);
        colour.lerp(block.wallColour, t);
      }

      position.applyQuaternion(sway);
      quaternion.premultiply(sway);
      position.x += centreX;
      position.y += centreY;

      // Past the viewer
      if (state.exit > 0) {
        const t = stagger(state.exit, block.delayWall, 0.8);
        position.lerp(block.out, t * t);
        quaternion.slerp(block.turn, t * 0.8);
      }

      // Blocks near the pointer rise out of the plate, or sink into the wall.
      const near = 1 - Math.hypot(position.x - pointerX, position.y - pointerY) / (small ? 2.4 : 3.2);
      const target = near > 0 ? near * near * point.strength * MathUtils.lerp(1.5, -1.1, wallEase) * (1 - state.exit) * state.build : 0;
      block.lift += (target - block.lift) * follow;
      if (Math.abs(block.lift) > 0.001) {
        if (wallProgress > 0.5) normal.set(0, 0, 1);
        else normal.copy(Y).applyQuaternion(quaternion);
        position.addScaledVector(normal, block.lift);
      }

      place(i, size);
    }
    commit();

    pose.x = centre.x;
    pose.y = centre.y;
    pose.scale = stackSize;
    pose.gap = gap;
    pose.turn.copy(sway).multiply(stackTurn);

    // Screen positions of the outer corner of each plate, for the labels.
    for (let layer = 0; layer < 3; layer++) {
      const reach = (side / 2) * (1 + explode * 0.12);
      position
        .set(reach, (1 - layer) * gap, reach)
        .multiplyScalar(stackSize)
        .applyQuaternion(stackTurn)
        .applyQuaternion(sway);
      position.x += centre.x;
      position.y += centre.y;
      position.project(camera);
      layerPoints[layer].x = ((position.x + 1) / 2) * width;
      layerPoints[layer].y = ((1 - position.y) / 2) * height;
    }
  }

  return {
    mesh,
    side,
    pose,
    layerPoints,
    update,
    updateShape,
    resize,
    setTheme,
    setScreens,
    dispose() {
      request++;
      textures.forEach((texture) => texture.dispose());
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
