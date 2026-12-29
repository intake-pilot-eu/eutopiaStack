import {
  ACESFilmicToneMapping, BackSide, CatmullRomCurve3, Color, DirectionalLight, FogExp2, HemisphereLight, Mesh, NoColorSpace, PCFShadowMap,
  PMREMGenerator, PerspectiveCamera, Raycaster, Scene, ShaderMaterial, SphereGeometry, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from "three";
import { FLAT_ORIGIN, buildApartment, buildHouse, buildStreet, lightLevels } from "./build";
import { FLATS } from "./flats";
import { makeTextures } from "./textures";

/** Stops of the walk, in order. The page has one section for each. */
export const STOPS = ["street", "house", "balcony", "doors", "living", "evening", "choose"] as const;
export const CHOOSE = STOPS.length - 1;

type Pose = { at: [number, number, number]; look: [number, number, number]; fov?: number };
/** `turn` adds full circles, so that the camera turns the intended way round. */
type Stop = Pose & { portrait?: Partial<Pose>; via?: [number, number, number][]; turn?: number };

const eye = FLAT_ORIGIN[1] + 1.55;
const PATH: Stop[] = [
  { at: [-20, 1.7, 16.6], look: [-3, 7.2, 0], fov: 50, portrait: { at: [-20, 1.7, 14], look: [3, 7.6, 2] } },
  { at: [-8, 3, 19.5], look: [0.6, 8.6, 0], fov: 50, portrait: { at: [-7, 3, 30], look: [0, 9.2, 0] } },
  { at: [-3.4, eye + 1.5, 7.6], look: [5.6, eye - 0.9, 1.4], fov: 50, via: [[-8, 9, 17]], portrait: { at: [-2.6, eye + 1.4, 9.4], look: [5, eye - 0.6, 1.4] } },
  { at: [3.5, eye + 0.1, 3.1], look: [3.5, eye - 0.25, -6], fov: 50, portrait: { at: [3.5, eye + 0.1, 3.4] } },
  { at: [4.9, eye + 0.1, -1.0], look: [2.3, eye - 0.62, -6.4], fov: 56, via: [[3.7, eye + 0.05, 0.6]], portrait: { at: [6.1, eye + 0.1, -0.9], look: [1.9, eye - 0.9, -4.4] } },
  { at: [3.75, eye, -5.7], look: [2.9, eye - 0.38, 0], fov: 58, via: [[3.6, eye, -3]], portrait: { at: [5.2, eye, -5.6], look: [2.2, eye - 0.65, -0.6] } },
  {
    at: [0, 11.5, 33], look: [0, 9.2, 0], fov: 44, turn: 1,
    via: [[3.45, eye + 0.05, -1.2], [3.5, eye + 0.5, 5], [6, eye + 2, 22]],
    portrait: { at: [0, 11.5, 39], look: [0, 9, 0] },
  },
];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number, a: number, b: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function headings(pose: Pose, turn = 0) {
  const [dx, dy, dz] = [0, 1, 2].map((i) => pose.look[i] - pose.at[i]);
  return { yaw: Math.atan2(-dx, -dz) + turn * Math.PI * 2, pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}

function makePath(portrait: boolean) {
  const stops = PATH.map((stop) => {
    const pose = { ...stop, ...(portrait ? stop.portrait : null) };
    const heading = headings(pose, stop.turn);
    // Facing the window the angle jumps from -180 to 180 degrees. Keep the turn going to the left.
    if (heading.yaw < -Math.PI / 2) heading.yaw += Math.PI * 2;
    const fov = portrait ? (pose.fov ?? 50) + 18 : pose.fov ?? 50;
    return { ...pose, ...heading, fov };
  });
  const curves = stops.slice(1).map(
    (stop, i) => new CatmullRomCurve3([stops[i].at, ...(stop.via ?? []), stop.at].map((p) => new Vector3(...p)), false, "centripetal"),
  );
  return { stops, curves };
}

const SKY = {
  top: [new Color("#6d9fc4"), new Color("#5a7fae"), new Color("#0f1f3d")],
  horizon: [new Color("#f3e2c2"), new Color("#f4b98a"), new Color("#5a6187")],
  sun: [new Color("#fff0cc"), new Color("#ffb066"), new Color("#c9705a")],
};
/** 0 is late afternoon, 0.5 sunset, 1 blue evening. */
function blend(list: Color[], e: number, out: Color) {
  return e < 0.5 ? out.lerpColors(list[0], list[1], e * 2) : out.lerpColors(list[1], list[2], e * 2 - 1);
}

export type TopolaScene = Awaited<ReturnType<typeof createScene>>;

export async function createScene(canvas: HTMLCanvasElement, options: { still: boolean; phone: boolean }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // The sun stays in place, so shadows are drawn once and kept.
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.08, 600);
  camera.rotation.order = "YXZ";
  const fog = new FogExp2("#ffffff", 0.0052);
  scene.fog = fog;

  const sunDirection = new Vector3(-0.62, 0.5, 0.72).normalize();
  const skyMaterial = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new Color() }, horizon: { value: new Color() }, sun: { value: new Color() },
      direction: { value: sunDirection.clone() }, evening: { value: 0 },
    },
    vertexShader: "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform vec3 top, horizon, sun, direction; uniform float evening; varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 c = mix(horizon, top, 1.0 - pow(1.0 - h, 3.2));
        float toSun = max(dot(d, direction), 0.0);
        c += sun * (pow(toSun, 6.0) * 0.22 + pow(toSun, 90.0) * 0.5) * (1.0 - evening);
        vec2 p = d.xz / (h + 0.16) * 1.5;
        float cloud = noise(p * vec2(0.8, 2.2)) * 0.55 + noise(p * vec2(1.9, 4.6) + 7.0) * 0.3 + noise(p * vec2(4.3, 9.0) + 3.0) * 0.15;
        cloud = smoothstep(0.5, 0.85, cloud) * smoothstep(0.02, 0.2, h);
        c = mix(c, mix(sun, horizon, 0.45) * mix(1.12, 0.8, evening), cloud * 0.55);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new SphereGeometry(400, 32, 20), skyMaterial);
  sky.frustumCulled = false;
  scene.add(sky);

  const textures = makeTextures();
  const lightMap = await new TextureLoader().loadAsync("/topola/light.png");
  lightMap.colorSpace = NoColorSpace;
  lightMap.flipY = false;
  lightMap.generateMipmaps = false;
  lightMap.minFilter = lightMap.magFilter;
  lightMap.channel = 1;

  const house = buildHouse(textures);
  const street = buildStreet(textures, options.phone ? 0.45 : 1);
  const apartment = buildApartment(textures, lightMap);
  scene.add(house.group, street.group, apartment.group);

  const sun = new DirectionalLight("#fff", 3);
  sun.position.copy(sunDirection).multiplyScalar(70).add(new Vector3(0, 6, 4));
  sun.target.position.set(0, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(options.phone ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -40, right: 34, top: 21, bottom: -17, near: 5, far: 150 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  const ambient = new HemisphereLight("#fff", "#8a7a66", 1);
  scene.add(sun, sun.target, ambient);

  const applySky = (e: number) => {
    const u = skyMaterial.uniforms;
    blend(SKY.top, e, u.top.value);
    blend(SKY.horizon, e, u.horizon.value);
    blend(SKY.sun, e, u.sun.value);
    u.evening.value = e;
    fog.color.copy(u.horizon.value);
  };

  // Reflections come from the afternoon sky and are dimmed towards the evening.
  applySky(0.1);
  const pmrem = new PMREMGenerator(renderer);
  const skyScene = new Scene();
  skyScene.add(new Mesh(sky.geometry, skyMaterial));
  const environment = pmrem.fromScene(skyScene, 0, 1, 500);
  scene.environment = environment.texture;
  pmrem.dispose();

  const roomTint = new Color();
  let picked = "403";
  const applyEvening = (e: number, choosing: number) => {
    applySky(e);
    const daylight = 1 - smooth(e, 0.25, 0.72);
    sun.color.set("#ffd9a0").lerp(roomTint.set("#ff8f52"), smooth(e, 0.1, 0.6));
    sun.intensity = 3.9 * daylight;
    ambient.intensity = mix(0.8, 2.9, smooth(e, 0.3, 0.9));
    ambient.color.set("#dfe9f2").lerp(roomTint.set("#6f86bd"), smooth(e, 0.3, 0.9));
    ambient.groundColor.set("#a08a70").lerp(roomTint.set("#4c4358"), smooth(e, 0.3, 0.9));
    scene.environmentIntensity = mix(0.55, 0.16, smooth(e, 0.2, 0.85));
    renderer.toneMappingExposure = mix(0.95, 1.12, e);
    lightLevels.day.value = mix(1.9, 0.14, smooth(e, 0.2, 0.9));
    lightLevels.lamp.value = mix(0.4, 2.2, smooth(e, 0.15, 0.8));
    apartment.setLamps(smooth(e, 0, 0.6));
    street.setEvening(e);
    house.shopMaterial.color.setRGB(1, 0.72, 0.42).multiplyScalar(mix(0.34, 0.95, smooth(e, 0.1, 0.7)));
    house.rooms.forEach(({ id, material }, i) => {
      // Before the last stop some homes are lit and some are not. At the last stop the light shows what is available.
      const usual = mix(0.2, i % 3 === 1 ? 0.12 : 0.95, smooth(e, 0.15 + (i % 5) * 0.08, 0.5 + (i % 5) * 0.08));
      const status = FLATS.find((flat) => flat.id === id)!.status;
      const shown = status === "free" ? 0.95 : status === "reserved" ? 0.42 : 0.07;
      const level = mix(usual, shown, choosing);
      const cool = status === "reserved" ? choosing : 0;
      material.color.setRGB(1, mix(0.68, 0.36, cool), mix(0.3, 0.22, cool)).multiplyScalar(level);
    });
    house.setMarker(choosing > 0.6 ? picked : null);
  };

  let width = 1;
  let height = 1;
  let portrait = false;
  let path = makePath(false);
  /** Share of the picture covered by the apartment list: from the right on wide screens, from the bottom on phones. */
  let cover = { x: 0, y: 0 };
  let ratio = Math.min(window.devicePixelRatio || 1, options.phone ? 2 : 1.75);
  const point = new Vector3();

  const pose = (k: number, time: number) => {
    const stage = clamp(k, 0, CHOOSE);
    const i = Math.min(CHOOSE - 1, Math.floor(stage));
    const f = stage - i;
    // Rest at each stop, then move on.
    const t = smooth(f, 0.12, 1);
    const a = path.stops[i];
    const b = path.stops[i + 1];
    path.curves[i].getPoint(t, point);
    camera.position.copy(point);
    let turn = t;
    // On the way out, look ahead until the balcony is behind us and only then turn round.
    if (i === CHOOSE - 1) turn = smooth(t, 0.42, 1);
    if (i === 4) turn = smooth(t, 0.08, 0.95);
    camera.rotation.y = mix(a.yaw, b.yaw, turn);
    camera.rotation.x = mix(a.pitch, b.pitch, turn);
    if (!options.still) {
      camera.rotation.y += Math.sin(time * 0.23) * 0.004;
      camera.rotation.x += Math.sin(time * 0.31) * 0.003;
    }
    camera.fov = mix(a.fov, b.fov, t);
    // On phones the buttons at the top cover a strip of the picture as well.
    const header = cover.y > 0 ? 64 : 0;
    const choosing = smooth(stage, CHOOSE - 0.45, CHOOSE);
    if (choosing > 0) camera.setViewOffset(width, height, (cover.x * width * choosing) / 2, ((cover.y * height - header) * choosing) / 2, width, height);
    else camera.clearViewOffset();
    // Fit the whole house into the part of the screen that the list leaves free.
    if (choosing > 0) {
      const free = Math.min((width * (1 - cover.x)) / 26, (height * (1 - cover.y) - header) / 20.5);
      const distance = height / (2 * Math.tan((b.fov * Math.PI) / 360) * free);
      camera.position.z = mix(camera.position.z, Math.max(distance, 26), choosing);
    }
    camera.updateProjectionMatrix();
    house.setDoors(smooth(stage, 2.3, 3.25));
    applyEvening([0, 0.04, 0.12, 0.2, 0.27, 0.8, 1].reduce((value, e, n, all) => (n === i ? mix(e, all[n + 1], t) : value), 0), choosing);
  };

  let target = 0;
  let current = 0;
  let running = false;
  let handle = 0;
  let last = 0;
  let slow = 0;
  let onFrame: ((k: number) => void) | null = null;

  const draw = (now: number) => {
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    current = options.still ? Math.round(target) : current + (target - current) * (1 - Math.exp(-seconds * 6.5));
    if (Math.abs(target - current) < 0.0004 && !options.still) current = target;
    if (!options.still) street.wind.value = now / 1000;
    pose(current, now / 1000);
    renderer.render(scene, camera);
    onFrame?.(current);
    // Lower the resolution on devices that cannot keep up.
    if (seconds > 0.026) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 30 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25);
      slow = 0;
      renderer.setPixelRatio(ratio);
    }
  };
  const loop = (now: number) => {
    if (!running) return;
    draw(now);
    handle = requestAnimationFrame(loop);
  };
  /** With reduced motion nothing moves by itself, so a picture is drawn only when something changes. */
  const refresh = () => {
    if (options.still) requestAnimationFrame(draw);
  };

  const resize = (w: number, h: number) => {
    width = w;
    height = h;
    const tall = w / h < 0.85;
    if (tall !== portrait) {
      portrait = tall;
      path = makePath(tall);
    }
    camera.aspect = w / h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    refresh();
  };

  const raycaster = new Raycaster();
  renderer.shadowMap.needsUpdate = true;
  pose(0, 0);
  await renderer.compileAsync(scene, camera);

  return {
    resize,
    setProgress(k: number, jump = false) {
      target = k;
      if (jump) current = k;
      refresh();
    },
    setPicked(id: string) {
      picked = id;
      refresh();
    },
    setCover(x: number, y: number) {
      cover = { x, y };
      refresh();
    },
    setRunning(on: boolean) {
      if (on === running) return;
      running = on && !options.still;
      cancelAnimationFrame(handle);
      last = performance.now();
      if (running) handle = requestAnimationFrame(loop);
      else refresh();
    },
    onFrame(callback: (k: number) => void) {
      onFrame = callback;
    },
    /** Apartment under a point of the canvas, given in pixels. */
    pick(x: number, y: number): string | null {
      raycaster.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      return raycaster.intersectObjects(house.targets, false)[0]?.object.userData.id ?? null;
    },
    dispose() {
      running = false;
      cancelAnimationFrame(handle);
      environment.dispose();
      renderer.dispose();
    },
  };
}
