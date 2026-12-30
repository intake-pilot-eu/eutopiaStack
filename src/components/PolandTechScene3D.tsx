"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Color,
  HalfFloatType,
  MathUtils,
  NoToneMapping,
  Plane,
  PMREMGenerator,
  Raycaster,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type PerspectiveCamera,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createPoland, type Theme } from "@/lib/scene/poland";
import { HUB, SPOTS } from "@/lib/scene/geography";
import { gateView, openingAt, viewAt, type Stop, type View } from "@/lib/scene/views";
import { getTour, tourClock } from "@/lib/tour";

type Point = { x: number; y: number };
/** Screen positions for the labels in SceneLayer.tsx, and how visible they are. */
export type SceneLabels = {
  layers: Point[];
  layerNames: number;
  cities: Point[];
  cityNames: number;
  pointer: Point | null;
  /** Where the map sits: 1 right, -1 left, 0 in the middle. The text is on the other side. */
  side: number;
  dim: number;
};
type SceneProps = {
  theme: Theme;
  /** False while something solid covers the scene. Nothing is drawn then. */
  active: boolean;
  /** The parts of the page that have a view of their own, from top to bottom. */
  stops: Stop[];
  paused: boolean;
  onFrame: (frame: SceneLabels) => void;
};

const GROW_SECONDS = 2.6;
const GROUND = new Plane(new Vector3(0, 1, 0), 0);
/** The same as --bg in globals.css. */
const BACKGROUND = { dark: "#09090b", light: "#ffffff" };

/** Glow around bright parts. Only for the dark theme on larger devices. */
function useBloom(enabled: boolean) {
  const { gl, scene, camera, size } = useThree();
  const dpr = useThree((state) => state.viewport.dpr);
  const bloom = useMemo(() => {
    if (!enabled) return null;
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, target);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new Vector2(256, 256), 0.55, 0.6, 0.72));
    composer.addPass(new OutputPass());
    return composer;
  }, [enabled, gl, scene, camera]);
  useEffect(() => {
    bloom?.setPixelRatio(dpr);
    bloom?.setSize(size.width, size.height);
  }, [bloom, dpr, size]);
  useEffect(() => () => bloom?.dispose(), [bloom]);
  return bloom;
}

function Scene({ theme, active, stops, paused, onFrame, small, glow }: SceneProps & { small: boolean; glow: boolean }) {
  const { gl, scene } = useThree();
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const poland = useMemo(() => createPoland(small), [small]);
  const bloom = useBloom(glow && theme === "dark");

  useEffect(() => () => poland.dispose(), [poland]);
  useEffect(() => {
    poland.setTheme(theme);
    scene.background = new Color(BACKGROUND[theme]);
    scene.environmentIntensity = theme === "dark" ? 0.85 : 0.5;
  }, [poland, scene, theme]);

  // Soft studio light, made once and reflected by every surface.
  useEffect(() => {
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    generator.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);

  // Without a WebGL context the page continues in its plain version.
  useEffect(() => {
    const onLost = () => {
      document.documentElement.dataset.lite = "";
    };
    gl.domElement.addEventListener("webglcontextlost", onLost);
    return () => gl.domElement.removeEventListener("webglcontextlost", onLost);
  }, [gl]);

  const mouse = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse")
        mouse.current = { x: (event.clientX / innerWidth) * 2 - 1, y: 1 - (event.clientY / innerHeight) * 2 };
    };
    const onLeave = () => {
      mouse.current = null;
    };
    addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const goal = useRef<View>({ turn: 0, rise: 0, distance: 0, aim: 0, x: 0, y: 0, gap: 0, dim: 0, hub: 0, names: 0 });
  const view = useRef<View | null>(null);
  const live = useRef({ time: 0, grow: 0, wake: 0, leanX: 0, leanY: 0, x: 0, z: 0, strength: 0 });
  const tools = useMemo(() => ({ ray: new Raycaster(), point: new Vector2(), hit: new Vector3(), corner: new Vector3() }), []);

  useFrame((_, elapsed) => {
    if (!active) return;
    const delta = Math.min(0.05, elapsed);
    const state = live.current;
    const wide = size.width / size.height > 1.05;
    if (!paused) state.time += delta;
    state.grow = Math.min(1, state.grow + delta / GROW_SECONDS);

    // The camera has some weight: it follows the scroll instead of being tied to it.
    const tour = getTour();
    const opening = tour.status === "running" && tour.stage === 0;
    if (tour.status === "gate") gateView(wide, goal.current);
    else if (opening) openingAt(tourClock.opening, wide, goal.current);
    else viewAt(stops, wide, goal.current);
    // The tour starts with a cut to its first position. Everything else is one movement.
    if (!view.current || (opening && tourClock.opening < 0.02)) view.current = { ...goal.current };
    // At the gate the lights are low. They come on when the tour or the visit begins.
    const lights = tour.status === "gate" ? 0.4 : opening ? MathUtils.smoothstep(tourClock.opening, 0.03, 0.6) * 0.95 + 0.05 : 1;
    state.wake += (lights - state.wake) * (1 - Math.exp(-delta * 3));
    const now = view.current;
    const follow = 1 - Math.exp(-delta * 5.5);
    for (const key of Object.keys(now) as (keyof View)[]) now[key] += (goal.current[key] - now[key]) * follow;

    const pointer = mouse.current;
    const soft = 1 - Math.exp(-delta * 4);
    state.leanX += ((pointer?.x ?? 0) - state.leanX) * soft;
    state.leanY += ((pointer?.y ?? 0) - state.leanY) * soft;

    const arrive = 1 - (1 - state.grow) ** 3;
    const turn = MathUtils.degToRad(now.turn + Math.sin(state.time * 0.12) * 7 + state.leanX * 8 - (1 - arrive) * 40);
    const rise = MathUtils.degToRad(now.rise - state.leanY * 4);
    // Narrow windows need more distance to fit the whole poland.
    const distance = now.distance * (wide ? Math.max(1, 1.5 / (size.width / size.height)) : 1) * (1.25 - arrive * 0.25);
    const eastward = HUB.x * now.hub;
    const southward = HUB.z * now.hub;
    camera.position.set(
      eastward + Math.sin(turn) * Math.cos(rise) * distance,
      now.aim + Math.sin(rise) * distance,
      southward + Math.cos(turn) * Math.cos(rise) * distance,
    );
    camera.lookAt(eastward, now.aim, southward);
    camera.setViewOffset(size.width, size.height, -now.x * size.width, -now.y * size.height, size.width, size.height);
    camera.updateMatrixWorld();

    // Towers near the pointer light up and rise.
    if (pointer) {
      tools.ray.setFromCamera(tools.point.set(pointer.x, pointer.y), camera);
      if (tools.ray.ray.intersectPlane(GROUND, tools.hit) && tools.hit.length() < 60) {
        state.x += (tools.hit.x - state.x) * soft * 1.6;
        state.z += (tools.hit.z - state.z) * soft * 1.6;
      }
    }
    state.strength += ((pointer ? 1 : 0) - state.strength) * soft;

    poland.update({ time: state.time, gap: now.gap, grow: arrive, wake: state.wake, pointer: state, dust: dpr * (small ? 2.6 : 3.2) });

    const toScreen = (x: number, y: number, z: number) => {
      const spot = tools.corner.set(x, y, z).project(camera);
      return { x: ((spot.x + 1) / 2) * size.width, y: ((1 - spot.y) / 2) * size.height };
    };
    onFrame({
      // The names of the layers sit on the edge that faces the visitor.
      layers: [0, 1, 2].map((i) => toScreen(Math.sin(turn) * 13, -i * now.gap - 1.2, Math.cos(turn) * 13)),
      layerNames: MathUtils.smoothstep(now.gap, 8.5, 10.8),
      cities: SPOTS.map(({ x, z }) => toScreen(x, 0.3, z)),
      cityNames: MathUtils.smoothstep(now.names, 0.75, 1) * MathUtils.smoothstep(state.grow, 0.8, 1),
      pointer: pointer && { x: ((pointer.x + 1) / 2) * size.width, y: ((1 - pointer.y) / 2) * size.height },
      side: wide ? MathUtils.clamp(now.x * 5, -1, 1) : 0,
      dim: now.dim,
    });
  });

  // Takes over drawing, so that a covered scene costs nothing.
  useFrame(() => {
    if (!active) return;
    if (bloom) bloom.render();
    else gl.render(scene, camera);
  }, 1);

  return (
    <>
      <directionalLight position={[-30, 50, 40]} intensity={theme === "dark" ? 0.9 : 1.7} />
      <directionalLight
        position={[40, 18, -30]}
        intensity={theme === "dark" ? 1.6 : 0.7}
        color={theme === "dark" ? "#5b9dff" : "#dbeafe"}
      />
      <primitive object={poland.root} />
    </>
  );
}

/** The one canvas of the page. SceneLayer.tsx keeps it behind the content. */
export function PolandTechScene3D(props: SceneProps) {
  const [small] = useState(() => matchMedia("(max-width: 767px), (pointer: coarse)").matches);
  // Starts sharp. Devices that can't hold the frame rate lose the glow first, then some pixels.
  const [level, setLevel] = useState(small ? 1 : 0);
  const sharpness = [1, 1, 0.75, 0.55, 0.42][level];
  return (
    <Canvas
      dpr={[sharpness, sharpness * 2]}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: NoToneMapping }}
      camera={{ fov: 30, near: 2, far: 420, position: [0, 20, 80] }}
      resize={{ scroll: false }}
      style={{ pointerEvents: "none" }}
    >
      <PerformanceMonitor onDecline={() => setLevel((value) => Math.min(4, value + 1))}>
        <Scene {...props} small={small} glow={level === 0} />
      </PerformanceMonitor>
    </Canvas>
  );
}
