import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  HemisphereLight,
  LineSegments,
  MathUtils,
  Mesh,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type Material,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { STREETS, addCity, randomizer } from "./city";
import { ramp, viewAt } from "./flight";
import { Kit } from "./kit";
import {
  beamMaterial,
  buildingMaterial,
  clockMaterial,
  createUniforms,
  groundMaterial,
  haloMaterial,
  hoopMaterial,
  routeMaterial,
  skyMaterial,
  streamMaterial,
  threadMaterial,
} from "./materials";
import { CLOCK, PALACE_HEIGHT, addPalace } from "./palace";

/** Colours at night and by day. Switching the theme moves smoothly from one to the other. */
const LOOKS = {
  dark: {
    uCity: "#141b2a",
    uStone: "#28344d",
    uGlass: "#1a2740",
    uPane: "#070c18",
    uGround: "#0b101b",
    uStreet: "#0d1524",
    uA: "#4f94ff",
    uB: "#1fd79a",
    uHigh: "#07080c",
    uLow: "#11203c",
    sun: "#a9c4ff",
    sky: "#5277c0",
    earth: "#0a1020",
  },
  light: {
    uCity: "#eeece7",
    uStone: "#e9e7e1",
    uGlass: "#b9d0e4",
    uPane: "#7f9cb8",
    uGround: "#ebe9e4",
    uStreet: "#c9ced6",
    uA: "#1d4ed8",
    uB: "#047857",
    uHigh: "#a9cdf2",
    uLow: "#f3f6fa",
    sun: "#fff5e4",
    sky: "#d5e6fb",
    earth: "#efe6d8",
  },
} as const;
type Tint = keyof (typeof LOOKS)["dark"];
const LEVELS = { dark: { sun: 0.24, hemi: 0.7, env: 0.5 }, light: { sun: 2.9, hemi: 0.95, env: 0.42 } };

export type Theme = keyof typeof LOOKS;

/** The four stops of the sprint route. It ends at the Palace. */
const ROUTE: [number, number][] = [
  [-17, -30],
  [-17, 18],
  [5, 18],
  [5, 30],
  [29, 30],
  [29, 6],
  [17, 6],
  [17, 0],
  [8, 0],
];
export const STOPS = [0, 0.3, 0.62, 1];

/** Everything on the stage: the Palace, the city, the sky, the lights and the camera. */
export function createWarsaw(gl: WebGLRenderer, small: boolean) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.5, 420);
  const uniforms = createUniforms();
  const random = randomizer(237);
  const fog = new Fog("#152648", 30, 140);
  scene.fog = fog;

  const kit = new Kit();
  addPalace(kit, small);
  addCity(kit, small);
  const buildings = new Mesh(kit.build(), buildingMaterial(uniforms));
  buildings.castShadow = buildings.receiveShadow = true;

  const plane = new PlaneGeometry(460, 460);
  plane.rotateX(-Math.PI / 2);
  const ground = new Mesh(plane, groundMaterial(uniforms, STREETS));
  ground.receiveShadow = true;

  const sky = new Mesh(new SphereGeometry(200, 32, 24), skyMaterial(uniforms));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(buildings, ground, sky);

  // The city never moves, so its shadows are drawn once.
  const sun = new DirectionalLight("#ffffff", 1);
  sun.position.set(40, 56, -54);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -64, right: 64, top: 56, bottom: -56, near: 10, far: 190 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  sun.target.position.set(-12, 0, 0);
  const hemi = new HemisphereLight("#ffffff", "#ffffff", 1);
  scene.add(sun, sun.target, hemi);

  const generator = new PMREMGenerator(gl);
  const studio = generator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = studio.texture;
  generator.dispose();

  // The clock has a face on each side.
  const faces = [0, 1, 2, 3].map((i) => {
    const face = new CircleGeometry(CLOCK.radius, 40);
    face.translate(0, CLOCK.y, CLOCK.out);
    face.rotateY((i * Math.PI) / 2);
    return face;
  });
  const clock = clockMaterial(uniforms);
  scene.add(new Mesh(mergeGeometries(faces), clock));

  const halo = haloMaterial(uniforms);
  const beacon = new Mesh(new PlaneGeometry(5, 5), halo);
  beacon.position.y = PALACE_HEIGHT;
  beacon.frustumCulled = false;
  beacon.renderOrder = 3;
  scene.add(beacon);

  // Streams of light around the tower.
  const count = small ? 320 : 900;
  const grains = new BufferGeometry();
  grains.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  grains.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: count * 4 }, random), 4));
  const stream = streamMaterial(uniforms);
  const particles = new Points(grains, stream);
  const threadSpots: number[] = [];
  const threadSeeds: number[] = [];
  for (let i = 0; i < (small ? 20 : 40); i++) {
    const [angle, reach, a, b] = [random() * 6.283, 3.6 + random() * 9, random(), random()];
    threadSpots.push(Math.cos(angle) * reach, 0, Math.sin(angle) * reach, Math.cos(angle) * reach, 32, Math.sin(angle) * reach);
    threadSeeds.push(a, b, a, b);
  }
  const threads = new BufferGeometry();
  threads.setAttribute("position", new BufferAttribute(new Float32Array(threadSpots), 3));
  threads.setAttribute("aSeed", new BufferAttribute(new Float32Array(threadSeeds), 2));
  const thread = threadMaterial(uniforms);
  const climbing = new LineSegments(threads, thread);

  // Wireframe rings.
  const hoopSpots: number[] = [];
  const hoopRing: number[] = [];
  const point = (i: number, r: number, y: number) => {
    const angle = (i / 96) * Math.PI * 2;
    hoopSpots.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
  };
  for (const ring of [0, 0.33, 0.66]) {
    for (let i = 0; i < 96; i++) {
      point(i, 1, 0);
      point(i + 1, 1, 0);
      point(i, 1, 0.7);
      point(i + 1, 1, 0.7);
      point(i, 1, 0);
      point(i + (i % 2), 1, 0.7);
      hoopRing.push(...Array<number>(6).fill(ring));
    }
  }
  const hoopShape = new BufferGeometry();
  hoopShape.setAttribute("position", new BufferAttribute(new Float32Array(hoopSpots), 3));
  hoopShape.setAttribute("aRing", new BufferAttribute(new Float32Array(hoopRing), 1));
  const hoop = hoopMaterial(uniforms);
  const hoops = new LineSegments(hoopShape, hoop);

  // Beams: one over the needle, and a marker for each step of the sprint.
  const beamShape = new CylinderGeometry(1, 1, 1, 20, 1, true);
  beamShape.translate(0, 0.5, 0);
  const crown = new Mesh(beamShape, beamMaterial(uniforms));
  crown.position.y = PALACE_HEIGHT;
  crown.scale.set(0.34, 26, 0.34);
  const curve = new CatmullRomCurve3(
    ROUTE.map(([x, z]) => new Vector3(x, 0.12, z)),
    false,
    "catmullrom",
    0.02,
  );
  const route = routeMaterial(uniforms);
  const path = new Mesh(new TubeGeometry(curve, 260, 0.17, 5), route);
  const markers = STOPS.map((stop, i) => {
    const marker = new Mesh(beamShape, beamMaterial(uniforms));
    marker.position.copy(curve.getPointAt(stop)).setY(0);
    marker.scale.set(0.8, i === 3 ? 0.01 : 13, 0.8);
    (marker.material as ReturnType<typeof beamMaterial>).uniforms.uTint.value = i / 3;
    return marker;
  });
  scene.add(particles, climbing, hoops, crown, path, ...markers);
  for (const item of [particles, climbing, hoops, crown, path, ...markers]) {
    item.frustumCulled = false;
    item.renderOrder = 2;
  }
  const lights = [stream, thread, hoop, route, halo, crown.material, ...markers.map((marker) => marker.material)] as Material[];

  // The two looks as colours that can be mixed.
  const tints = Object.fromEntries(
    Object.entries(LOOKS).map(([theme, look]) => [
      theme,
      Object.fromEntries(Object.entries(look).map(([key, value]) => [key, new Color(value)])),
    ]),
  ) as Record<Theme, Record<Tint, Color>>;
  let day = -1;
  const paint = (value: number) => {
    if (value === day) return;
    day = value;
    const mix = (key: Tint, target: Color) => target.lerpColors(tints.dark[key], tints.light[key], day);
    for (const key of ["uCity", "uStone", "uGlass", "uPane", "uGround", "uStreet", "uA", "uB", "uHigh", "uLow"] as const)
      mix(key, uniforms[key].value);
    mix("uLow", fog.color);
    mix("sun", sun.color);
    mix("sky", hemi.color);
    mix("earth", hemi.groundColor);
    sun.intensity = MathUtils.lerp(LEVELS.dark.sun, LEVELS.light.sun, day);
    hemi.intensity = MathUtils.lerp(LEVELS.dark.hemi, LEVELS.light.hemi, day);
    scene.environmentIntensity = MathUtils.lerp(LEVELS.dark.env, LEVELS.light.env, day);
    uniforms.uDay.value = day;
    for (const material of lights) material.blending = day < 0.5 ? AdditiveBlending : NormalBlending;
  };

  const lean = { x: 0, y: 0 };
  const label = new Vector3();
  let minute = -1;
  let dayNow: number | null = null;

  return {
    scene,
    camera,
    /** How bright the glow around lights is, from 0 to 1. */
    glow: () => 1 - uniforms.uDay.value,
    update(frame: {
      time: number;
      delta: number;
      progress: number;
      theme: Theme;
      pointer: { x: number; y: number };
      width: number;
      height: number;
      dpr: number;
    }) {
      const { time, delta, progress: p, pointer, width, height } = frame;
      const aspect = width / height;
      const wide = aspect > 1.05;
      const target = frame.theme === "light" ? 1 : 0;
      dayNow ??= target;
      dayNow += Math.sign(target - dayNow) * Math.min(Math.abs(target - dayNow), delta / 1.1);
      paint(dayNow * dayNow * (3 - 2 * dayNow));

      const follow = 1 - Math.exp(-delta * 3);
      lean.x += (pointer.x - lean.x) * follow;
      lean.y += (pointer.y - lean.y) * follow;

      const view = viewAt(p, wide);
      // Narrow and square windows need more distance to show the same part of the city.
      const fit = wide ? Math.max(1, 1.45 / aspect) ** 0.7 : Math.max(1, 0.5 / aspect) ** 0.8;
      const away = view.away * fit;
      const turn = MathUtils.degToRad(view.turn + Math.sin(time * 0.1) * 1.6 - lean.x * 3.2);
      camera.position.set(
        Math.cos(turn) * away,
        Math.max(0.7, view.height * fit + lean.y * 0.9 + Math.sin(time * 0.17) * 0.25),
        Math.sin(turn) * away,
      );
      camera.lookAt(0, view.aim, 0);
      camera.aspect = aspect;
      camera.fov = wide ? 46 : 44;
      camera.setViewOffset(width, height, -view.x * width, view.y * height, width, height);
      camera.updateMatrixWorld();
      const distance = camera.position.length();
      fog.near = distance + view.near;
      fog.far = distance + view.far;

      uniforms.uTime.value = time;
      uniforms.uWake.value = Math.min(1, uniforms.uWake.value + delta / 2.6);
      uniforms.uScale.value = frame.dpr;
      uniforms.uStream.value = 1 - ramp(p, 0.5, 0.66) * 0.75 - ramp(p, 0.76, 0.86) * 0.25;
      uniforms.uOrbit.value = ramp(p, 0.17, 0.3) * (1 - ramp(p, 0.5, 0.62));
      uniforms.uRoute.value = ramp(p, 0.52, 0.6) * (1 - ramp(p, 0.76, 0.84));
      uniforms.uReach.value = MathUtils.clamp((p - 0.55) / 0.14, 0, 1);
      uniforms.uCalm.value = ramp(p, 0.72, 0.84);
      // Each capability lights its own part of the tower: the base, the shaft, the crown.
      const step = MathUtils.clamp((p - 0.25) / 0.2, 0, 1) * 3 - 0.5;
      const levels = [2.4, 8.6, 17.5];
      const at = MathUtils.clamp(step, 0, 2);
      const from = Math.min(1, Math.floor(at));
      uniforms.uFocus.value.set(MathUtils.lerp(levels[from], levels[from + 1], ramp(at - from, 0.3, 0.7)), uniforms.uOrbit.value);
      hoops.visible = uniforms.uOrbit.value > 0.01;
      path.visible = uniforms.uRoute.value > 0.01;
      markers.forEach((marker, i) => {
        marker.visible = path.visible;
        (marker.material as ReturnType<typeof beamMaterial>).uniforms.uPower.value =
          uniforms.uRoute.value * (0.18 + 0.82 * ramp(uniforms.uReach.value, STOPS[i] - 0.04, STOPS[i] + 0.02));
      });
      (crown.material as ReturnType<typeof beamMaterial>).uniforms.uPower.value =
        0.26 * ramp(uniforms.uWake.value, 0.8, 1) * (1 - uniforms.uCalm.value) * (1 - uniforms.uDay.value * 0.75);

      // The hands move once a minute, in the time of Warsaw.
      const now = Math.floor(Date.now() / 60000);
      if (now !== minute) {
        minute = now;
        const [hours, minutes] = new Date().toLocaleTimeString("en-GB", { timeZone: "Europe/Warsaw" }).split(":").map(Number);
        clock.uniforms.uHands.value.set(((hours % 12) + minutes / 60) / 12, minutes / 60, 0);
      }
    },
    /** Screen positions of the four sprint markers, and how visible they are. */
    markers(width: number, height: number) {
      return markers.map((marker, i) => {
        label
          .copy(marker.position)
          .setY(i === 3 ? PALACE_HEIGHT + 1.5 : 9)
          .project(camera);
        return {
          x: ((label.x + 1) / 2) * width,
          y: ((1 - label.y) / 2) * height,
          shows: uniforms.uRoute.value * ramp(uniforms.uReach.value, STOPS[i] - 0.04, STOPS[i] + 0.02),
        };
      });
    },
    dispose() {
      scene.traverse((item) => {
        if (item instanceof Mesh || item instanceof Points || item instanceof LineSegments) {
          item.geometry.dispose();
          (item.material as Material).dispose();
        }
      });
      sun.shadow.map?.dispose();
      studio.dispose();
    },
  };
}
