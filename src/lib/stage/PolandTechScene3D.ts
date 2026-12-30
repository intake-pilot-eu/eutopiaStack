import {
  Color,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { HUB, SPOTS } from "@/lib/scene/geography";
import { createPoland, type Theme } from "@/lib/scene/poland";
import { mapView, type View } from "@/lib/scene/views";
import type { Frame } from "./photo";

type Point = { x: number; y: number };
/** Screen positions for the labels in StageLayer.tsx, and how visible they are. */
export type MapLabels = { layers: Point[]; layerNames: number; cities: Point[]; cityNames: number };

const GROUND = new Plane(new Vector3(0, 1, 0), 0);
/** The same as --bg in globals.css. */
const BACKGROUND = { dark: "#09090b", light: "#ffffff" };

/** The 3D map of Poland: glass plates, Warsaw's towers, city beacons and light arcs to Berlin and Paris. */
export function createPolandTechScene3D(gl: WebGLRenderer, small: boolean) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 2, 420);
  const poland = createPoland(small);
  const key = new DirectionalLight("#ffffff", 0.9);
  key.position.set(-30, 50, 40);
  const rim = new DirectionalLight("#5b9dff", 1.6);
  rim.position.set(40, 18, -30);
  scene.add(poland.root, key, rim);

  // Soft studio light, made once and reflected by every surface.
  const generator = new PMREMGenerator(gl);
  const studio = generator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = studio.texture;
  generator.dispose();

  const goal: View = { turn: 0, rise: 0, distance: 0, aim: 0, x: 0, y: 0, gap: 0, hub: 0, names: 0 };
  let view: View | null = null;
  const state = { grow: 0, leanX: 0, leanY: 0, x: 0, z: 0, strength: 0 };
  const ray = new Raycaster();
  const point = new Vector2();
  const hit = new Vector3();
  const corner = new Vector3();

  return {
    scene,
    camera,
    setTheme(theme: Theme) {
      const dark = theme === "dark";
      poland.setTheme(theme);
      scene.background = new Color(BACKGROUND[theme]);
      scene.environmentIntensity = dark ? 0.85 : 0.5;
      key.intensity = dark ? 0.9 : 1.7;
      rim.intensity = dark ? 1.6 : 0.7;
      rim.color.set(dark ? "#5b9dff" : "#dbeafe");
    },
    /** Lets the towers rise again on the next visit. */
    rewind() {
      state.grow = 0;
      view = null;
    },
    update(
      { time, progress, delta, pointer, aspect }: Frame,
      { width, height, dpr, hover }: { width: number; height: number; dpr: number; hover: boolean },
    ): MapLabels {
      const wide = aspect > 1.05;
      state.grow = Math.min(1, state.grow + delta / 2.2);
      mapView(progress, wide, goal);
      view ??= { ...goal };
      const follow = 1 - Math.exp(-delta * 4);
      for (const name of Object.keys(view) as (keyof View)[]) view[name] += (goal[name] - view[name]) * follow;
      state.leanX += (pointer.x - state.leanX) * follow;
      state.leanY += (pointer.y - state.leanY) * follow;

      const arrive = 1 - (1 - state.grow) ** 3;
      const turn = MathUtils.degToRad(view.turn + Math.sin(time * 0.12) * 7 + state.leanX * 8 - (1 - arrive) * 40);
      const rise = MathUtils.degToRad(view.rise - state.leanY * 4);
      // Narrow windows need more distance to fit the whole country.
      const distance = view.distance * (wide ? Math.max(1, 1.5 / aspect) : 1) * (1.25 - arrive * 0.25);
      const eastward = HUB.x * view.hub;
      const southward = HUB.z * view.hub;
      camera.aspect = aspect;
      camera.position.set(
        eastward + Math.sin(turn) * Math.cos(rise) * distance,
        view.aim + Math.sin(rise) * distance,
        southward + Math.cos(turn) * Math.cos(rise) * distance,
      );
      camera.lookAt(eastward, view.aim, southward);
      camera.setViewOffset(width, height, -view.x * width, -view.y * height, width, height);
      camera.updateMatrixWorld();

      // Towers near the pointer light up and rise.
      if (hover) {
        ray.setFromCamera(point.set(pointer.x, pointer.y), camera);
        if (ray.ray.intersectPlane(GROUND, hit) && hit.length() < 60) {
          state.x += (hit.x - state.x) * follow * 1.6;
          state.z += (hit.z - state.z) * follow * 1.6;
        }
      }
      state.strength += ((hover ? 1 : 0) - state.strength) * follow;
      poland.update({ time, gap: view.gap, grow: arrive, wake: 1, pointer: state, dust: dpr * (small ? 2.6 : 3.2) });

      const toScreen = (x: number, y: number, z: number) => {
        const spot = corner.set(x, y, z).project(camera);
        return { x: ((spot.x + 1) / 2) * width, y: ((1 - spot.y) / 2) * height };
      };
      return {
        // The names of the layers sit on the edge that faces the visitor.
        layers: [0, 1, 2].map((i) => toScreen(Math.sin(turn) * 13, -i * view!.gap - 1.2, Math.cos(turn) * 13)),
        layerNames: MathUtils.smoothstep(view.gap, 8.5, 10.8),
        cities: SPOTS.map(({ x, z }) => toScreen(x, 0.3, z)),
        cityNames: MathUtils.smoothstep(view.names, 0.75, 1) * MathUtils.smoothstep(state.grow, 0.8, 1),
      };
    },
    dispose() {
      poland.dispose();
      studio.dispose();
    },
  };
}
