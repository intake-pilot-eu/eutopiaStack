"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { HalfFloatType, NeutralToneMapping, PCFShadowMap, Vector2, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { flight, readScroll } from "@/lib/scene/flight";
import { createWarsaw, type Theme } from "@/lib/scene/warsaw";

export type Marker = { x: number; y: number; shows: number };
type SceneProps = { theme: Theme; paused: boolean; onMarkers: (markers: Marker[]) => void };

function Warsaw({ theme, paused, onMarkers, small, glow }: SceneProps & { small: boolean; glow: boolean }) {
  const gl = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const warsaw = useMemo(() => createWarsaw(gl, small), [gl, small]);
  const post = useMemo(() => {
    const composer = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: small ? 2 : 4 }));
    // Only lights brighter than white glow, so that stone and glass stay crisp.
    const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.5, 0.55, 0.92);
    composer.addPass(new RenderPass(warsaw.scene, warsaw.camera));
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return { composer, bloom };
  }, [gl, small, warsaw]);

  useEffect(
    () => () => {
      post.composer.dispose();
      post.bloom.dispose();
      warsaw.dispose();
    },
    [post, warsaw],
  );
  useEffect(() => {
    post.composer.setPixelRatio(dpr);
    post.composer.setSize(size.width, size.height);
  }, [post, size, dpr]);

  // Without a WebGL context the page continues in its plain version.
  useEffect(() => {
    const onLost = () => {
      document.documentElement.dataset.lite = "";
    };
    gl.domElement.addEventListener("webglcontextlost", onLost);
    return () => gl.domElement.removeEventListener("webglcontextlost", onLost);
  }, [gl]);

  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse")
        pointer.current = { x: (event.clientX / innerWidth) * 2 - 1, y: 1 - (event.clientY / innerHeight) * 2 };
    };
    const onLeave = () => {
      pointer.current = { x: 0, y: 0 };
    };
    addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const clock = useRef({ time: 0, ready: false });
  useFrame((_, elapsed) => {
    const delta = Math.min(0.1, elapsed);
    const state = clock.current;
    if (!paused) state.time += delta;
    const goal = readScroll();
    // The camera follows the page with some weight. A visitor who arrives in the middle starts there.
    flight.progress = state.ready ? flight.progress + (goal - flight.progress) * (1 - Math.exp(-delta * 3.4)) : goal;
    state.ready = true;
    const { width, height } = size;
    warsaw.update({ time: state.time, delta, progress: flight.progress, theme, pointer: pointer.current, width, height, dpr });
    const shine = warsaw.glow();
    if (glow && shine > 0.02) {
      post.bloom.strength = 0.5 * shine;
      post.composer.render(delta);
    } else gl.render(warsaw.scene, warsaw.camera);
    onMarkers(warsaw.markers(width, height));
  }, 1);

  return null;
}

/**
 * Warsaw around the Palace of Culture and Science, on the one canvas behind the page. The model is built from code
 * in src/lib/scene, and scrolling flies the camera along the path in flight.ts.
 */
export function WarsawPalaceScene3D(props: SceneProps) {
  const [small] = useState(() => matchMedia("(max-width: 767px), (pointer: coarse)").matches);
  // Starts sharp. Devices that can't hold the frame rate lose the glow first, then some pixels.
  const [level, setLevel] = useState(0);
  const sharpness = [1, 1, 0.75, 0.55, 0.42][level];
  return (
    <Canvas
      dpr={[sharpness, sharpness * (small ? 1.75 : 2)]}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: NeutralToneMapping }}
      shadows={{ type: PCFShadowMap }}
      resize={{ scroll: false }}
      style={{ pointerEvents: "none" }}
    >
      <PerformanceMonitor onDecline={() => setLevel((value) => Math.min(4, value + 1))}>
        <Warsaw {...props} small={small} glow={level === 0} />
      </PerformanceMonitor>
    </Canvas>
  );
}
