import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  Color,
  Group,
  ImageBitmapLoader,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector3,
  type WebGLRenderer,
} from "three";
import type { PhotoScene, WordPlace } from "./scenes";
import { createWord, disposeWord, type WordMesh } from "./words";

/** Vertical field of view of every photograph, as if one camera had taken them all. */
const TAN = Math.tan(MathUtils.degToRad(24));
/** The camera sees a little less than the photograph, so that it can move without reaching an edge. */
const MARGIN = 0.9;

/** How far words may reach towards the sides of the window. */
const INSIDE = 0.955;

export type Tier = "4k" | "2k" | "tall";
export type Frame = {
  time: number;
  /** Position in the scene, 0 when the visitor arrives and 1 when they leave. */
  progress: number;
  /** 0 to 1: how much of the scene shows. Words write themselves once it is clear. */
  presence: number;
  delta: number;
  pointer: { x: number; y: number };
  aspect: number;
  /** Share of the window height that the header covers. */
  header: number;
};

const loader = new ImageBitmapLoader();
loader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });

async function loadTexture(name: string, color: boolean) {
  const image = await loader.loadAsync(`/stage/${name}.webp`);
  const texture = new Texture(image);
  texture.flipY = false;
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = color ? LinearMipmapLinearFilter : LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = color;
  texture.anisotropy = color ? 4 : 1;
  texture.needsUpdate = true;
  return texture;
}

function freeTexture(texture: Texture | null) {
  if (!texture) return;
  (texture.image as ImageBitmap | undefined)?.close?.();
  texture.dispose();
}

/** A flat grid that the vertex shader pushes into depth. */
function createGrid(columns: number, rows: number) {
  const geometry = new BufferGeometry();
  const uv = new Float32Array((columns + 1) * (rows + 1) * 2);
  for (let y = 0, i = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      uv[i++] = x / columns;
      uv[i++] = y / rows;
    }
  }
  const index = new Uint32Array(columns * rows * 6);
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const a = y * (columns + 1) + x;
      const b = a + 1;
      const c = a + columns + 1;
      index.set([a, b, c, b, c + 1, c], i);
      i += 6;
    }
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setAttribute("position", new BufferAttribute(new Float32Array((uv.length / 2) * 3), 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

const VERTEX = `
  uniform sampler2D depthMap;
  uniform vec2 extent, range, crop;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    // The outermost points reach further, which hides the edge when the camera moves.
    vec2 stretched = (uv - 0.5) * 2.0;
    stretched += step(0.9999, abs(stretched)) * sign(stretched) * 0.4;
    vUv = uv;
    float d = texture2D(depthMap, vec2(mix(crop.x, crop.y, uv.x), uv.y)).r;
    vDepth = d;
    float z = 1.0 / mix(1.0 / range.y, 1.0 / range.x, d);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(stretched * extent * z, -z, 1.0);
  }`;

const FRAGMENT = `
  uniform sampler2D map;
  uniform float time, flicker, exposure;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vec3 color = texture2D(map, vUv).rgb * exposure;
    // Lit windows and flames breathe, in soft waves.
    float light = max(color.r, max(color.g, color.b));
    float beat = 0.5 + 0.25 * (sin(time * 2.3 + vUv.x * 61.0 + vUv.y * 23.0) + sin(time * 3.7 - vUv.x * 37.0 + vUv.y * 53.0));
    color *= 1.0 + flicker * smoothstep(0.35, 0.9, light) * step(0.05, vDepth) * (beat - 0.35) * 0.55;
    gl_FragColor = vec4(color, 1.0);
  }`;

/** One photograph as a space the camera can move in, with words between the things in it. */
export function createPhoto(config: PhotoScene, small: boolean) {
  const scene = new Scene();
  scene.background = new Color(config.mist).multiplyScalar(0.6);
  const camera = new PerspectiveCamera(40, 1, 0.1, 120);
  const uniforms = {
    map: { value: null as Texture | null },
    depthMap: { value: null as Texture | null },
    extent: { value: [TAN * config.aspect, TAN] },
    range: { value: [config.near, config.far] },
    crop: { value: [0, 1] },
    time: { value: 0 },
    flicker: { value: config.flicker ?? 0 },
    exposure: { value: config.exposure ?? 1 },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT });
  const photo = new Mesh(small ? createGrid(150, 210) : createGrid(480, 320), material);
  photo.frustumCulled = false;
  photo.visible = false;
  scene.add(photo);
  const words = new Group();
  scene.add(words);

  let tall = false;
  let wanted = "";
  let shown = "";
  let clock = 0;
  let bars: Mesh<BoxGeometry, MeshBasicMaterial>[] = [];
  const focus = new Vector3(0, 0, -config.focus);
  const corner = new Vector3();
  const lean = { x: 0, y: 0 };
  let items: { mesh: WordMesh; base: Vector3; size: number; float: number; delay: number; phase: number }[] = [];

  const depthToZ = (d: number) => 1 / MathUtils.lerp(1 / config.far, 1 / config.near, d);
  /** A point in the photograph, in the space of the scene. */
  const place = (u: number, v: number, d: number, target = new Vector3()) => {
    const z = depthToZ(d);
    const [from, to] = uniforms.crop.value;
    const x = ((u - from) / (to - from) - 0.5) * 2;
    return target.set(x * uniforms.extent.value[0] * z, (0.5 - v) * 2 * TAN * z, -z);
  };

  return {
    scene,
    camera,
    get ready() {
      return photo.visible;
    },
    get tier() {
      return shown;
    },
    async load(gl: WebGLRenderer, tier: Tier, light: boolean) {
      const file = light && config.day ? config.day : config.file;
      const name = `${file}-${tier}`;
      if (wanted === name) return;
      wanted = name;
      try {
        const [map, depth] = await Promise.all([loadTexture(name, true), loadTexture(`${file}-depth`, false)]);
        if (wanted !== name) {
          freeTexture(map);
          freeTexture(depth);
          return;
        }
        gl.initTexture(map);
        gl.initTexture(depth);
        freeTexture(uniforms.map.value);
        freeTexture(uniforms.depthMap.value);
        uniforms.map.value = map;
        uniforms.depthMap.value = depth;
        tall = tier === "tall";
        const crop = file === config.day && config.dayCrop ? config.dayCrop : config.crop;
        uniforms.crop.value = tall ? [...crop] : [0, 1];
        uniforms.extent.value = [TAN * config.aspect * (tall ? crop[1] - crop[0] : 1), TAN];
        photo.visible = true;
        shown = name;
      } catch {
        // The scene keeps its colour, and the next visit to it tries again.
        if (wanted === name) wanted = shown;
      }
    },
    setWords(texts: Record<string, string>, family: string, portrait: boolean) {
      items.forEach(({ mesh }) => {
        words.remove(mesh);
        disposeWord(mesh);
      });
      items = [];
      config.words.forEach((word, i) => {
        const text = texts[word.key];
        const spot: WordPlace | undefined = portrait ? word.tall : word.wide;
        if (!text || !spot) return;
        const mesh = createWord(text, word, family);
        const z = depthToZ(spot.depth);
        const crop = portrait ? config.crop : [0, 1];
        const height = 2 * TAN * z;
        const width = height * config.aspect;
        let size = spot.size * height;
        if (spot.fit) size = Math.min(size, (spot.fit * width) / mesh.ratio);
        const x = ((spot.at[0] - crop[0]) / (crop[1] - crop[0]) - 0.5) * width * (crop[1] - crop[0]);
        const base = new Vector3(x, (0.5 - spot.at[1]) * height, -z);
        const [rx, ry, rz] = spot.turn ?? [0, 0, 0];
        mesh.scale.setScalar(size);
        mesh.rotation.set(MathUtils.degToRad(rx), MathUtils.degToRad(ry), MathUtils.degToRad(rz));
        mesh.position.copy(base);
        words.add(mesh);
        items.push({ mesh, base, size, float: (word.float ?? 0) * height, delay: word.delay ?? 0, phase: i * 1.7 });
      });
    },
    /** Glowing columns that stand on something in the photograph. */
    setBars(values: number[], from: [number, number], to: [number, number], depth: [number, number], height: number, color: string) {
      bars.forEach((bar) => {
        words.remove(bar);
        bar.geometry.dispose();
        bar.material.dispose();
      });
      bars = values.map((value, i) => {
        const t = i / (values.length - 1);
        const d = MathUtils.lerp(depth[0], depth[1], t);
        const z = depthToZ(d);
        const tallness = value * height * 2 * TAN * z;
        const side = 0.016 * 2 * TAN * z;
        const box = new BoxGeometry(side, 1, side).translate(0, 0.5, 0);
        const shade = new Color(color).multiplyScalar(0.55 + value * 1.1);
        const bar = new Mesh(box, new MeshBasicMaterial({ color: shade, transparent: true, opacity: 0.92 }));
        place(MathUtils.lerp(from[0], to[0], t), MathUtils.lerp(from[1], to[1], t), d, bar.position);
        bar.rotation.y = -0.4;
        bar.userData.height = tallness;
        words.add(bar);
        return bar;
      });
    },
    /** Starts the words again, for a new visit to the scene. */
    rewind() {
      clock = 0;
    },
    update({ time, progress, presence, delta, pointer, aspect, header }: Frame) {
      uniforms.time.value = time;
      clock = presence > 0.45 ? clock + delta : Math.max(0, clock - delta * 2.5);
      const follow = 1 - Math.exp(-delta * 3);
      lean.x += (pointer.x - lean.x) * follow;
      lean.y += (pointer.y - lean.y) * follow;

      const sway = config.near * 0.045;
      const at = (i: 0 | 1 | 2) => MathUtils.lerp(config.from[i], config.to[i], progress);
      camera.position.set(at(0) + lean.x * sway + Math.sin(time * 0.17) * sway * 0.4, at(1) + lean.y * sway * 0.6, at(2));
      camera.lookAt(focus);

      // Cover the window, and use what is left over to show the better part of the photograph.
      const extent = uniforms.extent.value[0];
      const tangent = Math.min(TAN, extent / aspect) * MARGIN;
      camera.fov = MathUtils.radToDeg(Math.atan(tangent)) * 2;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const spareX = Math.max(0, extent * MARGIN - tangent * aspect);
      const spareY = Math.max(0, TAN * MARGIN - tangent);
      const [leanX, leanY] = config.lean ?? [0, 0];
      camera.projectionMatrix.elements[8] = (leanX * spareX) / (tangent * aspect);
      camera.projectionMatrix.elements[9] = (leanY * spareY) / tangent;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

      for (const { mesh, base, size, float, delay, phase } of items) {
        const reveal = MathUtils.smootherstep(clock - delay, 0, 1.1);
        mesh.visible = reveal > 0;
        mesh.material.uniforms.reveal.value = reveal;
        mesh.position.copy(base);
        mesh.position.y += Math.sin(time * 0.8 + phase) * float;
        // Every word stays inside the window and below the header, whatever its length and the shape of the window.
        const high = (camera.position.z - base.z) * tangent;
        const wide = high * aspect;
        const fit = Math.min(1, (INSIDE * 2 * wide) / (mesh.ratio * size));
        mesh.scale.setScalar(size * fit);
        const spot = corner.copy(mesh.position).project(camera);
        const halfX = (mesh.ratio * size * fit * (Math.cos(mesh.rotation.y) + Math.abs(Math.sin(mesh.rotation.y)) * 0.45)) / 2 / wide;
        const halfY = (size * fit) / 2 / high;
        const x = MathUtils.clamp(spot.x, Math.min(0, halfX - INSIDE), Math.max(0, INSIDE - halfX));
        const y = Math.min(spot.y, 1 - header * 2 - 0.03 - halfY);
        mesh.position.x += (x - spot.x) * wide;
        mesh.position.y += (y - spot.y) * high;
      }
      bars.forEach((bar, i) => {
        const grown = MathUtils.smootherstep(clock - 0.2 - i * 0.09, 0, 0.9);
        bar.visible = grown > 0;
        bar.scale.y = Math.max(0.001, grown * (bar.userData.height as number));
      });
    },
    dispose() {
      wanted = "";
      freeTexture(uniforms.map.value);
      freeTexture(uniforms.depthMap.value);
      items.forEach(({ mesh }) => disposeWord(mesh));
      bars.forEach((bar) => {
        bar.geometry.dispose();
        bar.material.dispose();
      });
      photo.geometry.dispose();
      material.dispose();
    },
  };
}

export type Photo = ReturnType<typeof createPhoto>;
