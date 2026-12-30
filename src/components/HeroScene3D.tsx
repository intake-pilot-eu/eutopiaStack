"use client";

import { Line, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  NeutralToneMapping,
  NormalBlending,
  PMREMGenerator,
  Shape as Outline,
  type Group,
  type Material,
  type MeshPhysicalMaterial,
  type PerspectiveCamera,
  type PointsMaterial,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createBlocks, DISTANCE, FOV, type LayerPoint, type SceneState, type Slot, type StackPose } from "@/lib/scene/block-scene";

export type SceneFrame =
  | { state: SceneState; slot?: undefined; screens: boolean }
  | { slot: Slot; pointer: SceneState["pointer"]; still: boolean; screens: boolean };

type Theme = "dark" | "light";
type SceneProps = {
  theme: Theme;
  /** Called once per frame. Null means that nothing is on screen, so nothing is drawn. */
  drive: (delta: number) => SceneFrame | null;
  onLabels: (points: LayerPoint[]) => void;
  /** Pictures for the wall, loaded once the visitor scrolls toward it. */
  screens: string[];
};

/** Lighting, glass and wireframe glow for both themes. */
const LOOKS = {
  dark: {
    glass: ["#3b82f6", "#c9dcff", "#10b981"],
    edge: ["#8fc0ff", "#eaf2ff", "#5ff0c0"],
    metal: "#c4d2ea",
    glassOpacity: 0.3,
    glow: 0.22,
    key: 2.4,
    environment: 0.7,
    particles: ["#7db4ff", "#34e0a8"],
  },
  light: {
    glass: ["#2563eb", "#5b718f", "#059669"],
    edge: ["#1d4ed8", "#1f2c44", "#047857"],
    metal: "#64748b",
    glassOpacity: 0.34,
    glow: 0.1,
    key: 2.1,
    environment: 0.95,
    particles: ["#1d4ed8", "#047857"],
  },
} as const;

type Point3 = [number, number, number];

function roundedSquare(half: number, radius: number) {
  const outline = new Outline();
  outline.moveTo(-half + radius, -half);
  outline.lineTo(half - radius, -half);
  outline.absarc(half - radius, -half + radius, radius, -Math.PI / 2, 0);
  outline.lineTo(half, half - radius);
  outline.absarc(half - radius, half - radius, radius, 0, Math.PI / 2);
  outline.lineTo(-half + radius, half);
  outline.absarc(-half + radius, half - radius, radius, Math.PI / 2, Math.PI);
  outline.lineTo(-half, -half + radius);
  outline.absarc(-half + radius, -half + radius, radius, Math.PI, Math.PI * 1.5);
  return outline;
}

/** Paths drawn on each plate, from 0 to 1 across it. They link the metal nodes. */
const TRACES: [number, number][][][] = [
  [
    [
      [0.2, 0.34],
      [0.2, 0.76],
      [0.34, 0.76],
    ],
    [
      [0.34, 0.2],
      [0.76, 0.2],
      [0.76, 0.48],
    ],
    [
      [0.34, 0.76],
      [0.62, 0.76],
    ],
  ],
  [
    [
      [0.2, 0.62],
      [0.48, 0.62],
    ],
    [
      [0.62, 0.48],
      [0.76, 0.48],
      [0.76, 0.2],
    ],
    [
      [0.48, 0.62],
      [0.48, 0.76],
      [0.76, 0.76],
    ],
  ],
  [
    [
      [0.2, 0.2],
      [0.2, 0.76],
    ],
    [
      [0.2, 0.2],
      [0.48, 0.2],
    ],
    [
      [0.2, 0.76],
      [0.48, 0.76],
      [0.76, 0.76],
      [0.76, 0.48],
    ],
  ],
];

const PLATE = 0.4; // thickness of the glass
const CORNERS = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x, z] as const));

/** Three glass plates on metal columns, with glowing outlines and particles in orbit. */
function GlassStack({
  theme,
  side,
  small,
  pose,
  glass,
}: {
  theme: Theme;
  side: number;
  small: boolean;
  pose: StackPose;
  glass: { value: number; spin: number };
}) {
  const look = LOOKS[theme];
  const root = useRef<Group>(null);
  const plates = useRef<(Group | null)[]>([]);
  const columns = useRef<Group>(null);
  const orbit = useRef<Group>(null);
  const dots = useRef<PointsMaterial>(null);
  const half = side / 2 + 0.25;
  const post = half - 0.75;

  const { plate, outline } = useMemo(() => {
    const shape = roundedSquare(half, 0.8);
    const plate = new ExtrudeGeometry(shape, {
      depth: PLATE - 0.12,
      bevelEnabled: true,
      bevelSize: 0.06,
      bevelThickness: 0.06,
      bevelSegments: 2,
      curveSegments: 8,
    });
    plate.rotateX(-Math.PI / 2);
    plate.translate(0, -PLATE / 2 + 0.06, 0);
    const points = shape.getPoints(8);
    const outline = [...points, points[0]].map((point): Point3 => [point.x * 1.012, 0, point.y * 1.012]);
    return { plate, outline };
  }, [half]);

  const particles = useMemo(() => {
    const count = small ? 70 : 170;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(count * 3), 3));
    const list = Array.from({ length: count }, (_, i) => {
      const noise = (n: number) => Math.abs(Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1;
      return {
        ring: i % 3,
        angle: noise(1) * Math.PI * 2,
        reach: 1 + (noise(2) - 0.5) * 0.09,
        lift: (noise(3) - 0.5) * 0.5,
        speed: 0.16 + noise(4) * 0.16,
      };
    });
    return { geometry, list };
  }, [small]);

  const sprite = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d")!;
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, "rgba(255,255,255,1)");
    fade.addColorStop(0.3, "rgba(255,255,255,0.85)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
    return new CanvasTexture(canvas);
  }, []);

  useEffect(() => {
    const tones = look.particles.map((value) => new Color(value));
    const attribute = particles.geometry.getAttribute("color");
    particles.list.forEach((dot, i) => tones[dot.ring % 2].toArray(attribute.array, i * 3));
    attribute.needsUpdate = true;
  }, [look, particles]);

  useEffect(
    () => () => {
      plate.dispose();
      particles.geometry.dispose();
      sprite.dispose();
    },
    [plate, particles, sprite],
  );

  useFrame(() => {
    const group = root.current;
    if (!group) return;
    const strength = glass.value;
    group.visible = strength > 0.01;
    if (!group.visible) return;
    group.position.set(pose.x, pose.y, 0);
    group.quaternion.copy(pose.turn);
    group.scale.setScalar(pose.scale);
    plates.current.forEach((item, i) => item && (item.position.y = (1 - i) * pose.gap));
    // Everything on the plates fades with them. Each material remembers its full opacity.
    group.traverse((item) => {
      const material = (item as unknown as { material?: Material }).material;
      if (!material) return;
      const full = material.userData.opacity as number | undefined;
      if (full !== undefined) material.opacity = full * strength;
    });
    if (columns.current) {
      columns.current.scale.set(strength, (pose.gap * 2 + 1.1) * strength, strength);
    }

    const reach = half * 1.52;
    const attribute = particles.geometry.getAttribute("position");
    particles.list.forEach((dot, i) => {
      const angle = dot.angle + glass.spin * dot.speed * (dot.ring === 1 ? -1 : 1);
      const x = Math.cos(angle) * reach * dot.reach;
      const z = Math.sin(angle) * reach * dot.reach;
      const tilt = [0.32, -0.42, 0.05][dot.ring];
      attribute.setXYZ(i, x, dot.lift + x * Math.sin(tilt), z);
    });
    attribute.needsUpdate = true;
    if (dots.current) dots.current.opacity = strength;
  });

  const at = (value: number) => (value - 0.5) * (side - 1);

  return (
    <group ref={root} visible={false}>
      {[0, 1, 2].map((i) => (
        <group
          key={i}
          ref={(element) => {
            plates.current[i] = element;
          }}
        >
          <mesh geometry={plate} renderOrder={3 - i}>
            <meshPhysicalMaterial
              key={theme}
              color={look.glass[i]}
              transparent
              depthWrite={false}
              roughness={0.08}
              metalness={0.1}
              clearcoat={1}
              clearcoatRoughness={0.05}
              envMapIntensity={1.6}
              emissive={look.glass[i]}
              emissiveIntensity={theme === "dark" ? 0.12 : 0}
              ref={(material: MeshPhysicalMaterial | null) => {
                if (material) material.userData.opacity = look.glassOpacity;
              }}
            />
          </mesh>
          {[PLATE / 2, -PLATE / 2].map((y, n) => (
            <group key={n} position-y={y}>
              <GlowLine points={outline} color={look.edge[i]} width={n ? 1 : 1.8} opacity={n ? 0.45 : 1} />
              {n === 0 && look.glow > 0 && !small && <GlowLine points={outline} color={look.edge[i]} width={9} opacity={look.glow} />}
            </group>
          ))}
          {TRACES[i].map((trace, n) => (
            <GlowLine
              key={n}
              points={trace.map(([x, z]): Point3 => [at(x), PLATE / 2 + 0.02, at(z)])}
              color={look.edge[i]}
              width={1.4}
              opacity={0.7}
            />
          ))}
          {CORNERS.map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x * post, 0, z * post]}>
              <cylinderGeometry args={[0.36, 0.36, PLATE + 0.3, 20]} />
              <Metal color={look.metal} />
            </mesh>
          ))}
        </group>
      ))}
      <group ref={columns}>
        {CORNERS.map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x * post, 0, z * post]}>
            <cylinderGeometry args={[0.15, 0.15, 1, 16]} />
            <Metal color={look.metal} />
          </mesh>
        ))}
      </group>
      <group ref={orbit}>
        <points geometry={particles.geometry} frustumCulled={false}>
          <pointsMaterial
            key={theme}
            ref={dots}
            vertexColors
            transparent
            depthWrite={false}
            map={sprite}
            size={small ? 0.5 : 0.42}
            blending={theme === "dark" ? AdditiveBlending : NormalBlending}
            toneMapped={false}
          />
        </points>
      </group>
    </group>
  );
}

function Metal({ color }: { color: string }) {
  return (
    <meshStandardMaterial
      color={color}
      metalness={0.95}
      roughness={0.22}
      transparent
      ref={(material: Material | null) => {
        if (material) material.userData.opacity = 1;
      }}
    />
  );
}

function GlowLine({ points, color, width, opacity }: { points: Point3[]; color: string; width: number; opacity: number }) {
  return (
    <Line
      points={points}
      color={color}
      lineWidth={width}
      transparent
      depthWrite={false}
      toneMapped={false}
      ref={(line) => {
        if (line) line.material.userData.opacity = opacity;
      }}
    />
  );
}

function Scene({ theme, drive, onLabels, screens, small }: SceneProps & { small: boolean }) {
  const { gl, scene } = useThree();
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const blocks = useMemo(() => createBlocks(camera, { small, anisotropy: gl.capabilities.getMaxAnisotropy() }), [camera, gl, small]);
  const glass = useMemo(() => ({ value: 0, spin: 0 }), []);
  const loaded = useRef("");
  const list = screens.join();

  useEffect(() => () => blocks.dispose(), [blocks]);
  useEffect(() => blocks.setTheme(theme), [blocks, theme]);

  // Soft studio light, made once and shared by the glass, the metal and the blocks.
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
  useEffect(() => {
    scene.environmentIntensity = LOOKS[theme].environment;
  }, [scene, theme]);

  // Without a WebGL context the page continues in its plain version.
  useEffect(() => {
    const onLost = () => {
      document.documentElement.dataset.lite = "";
    };
    gl.domElement.addEventListener("webglcontextlost", onLost);
    return () => gl.domElement.removeEventListener("webglcontextlost", onLost);
  }, [gl]);

  // Runs before the parts of the scene that depend on it.
  const show = useRef(false);
  useFrame((_, elapsed) => {
    const delta = Math.min(0.05, elapsed);
    const frame = drive(delta);
    show.current = Boolean(frame);
    glass.value = 0;
    if (!frame) return;
    blocks.resize(size.width, size.height);
    if (frame.screens && loaded.current !== list) {
      loaded.current = list;
      blocks.setScreens(list.split(","));
    }
    if (frame.slot) {
      blocks.updateShape(frame.slot, frame.pointer, frame.still, delta);
    } else {
      blocks.update(frame.state, delta);
      glass.value = frame.state.glass;
      if (!frame.state.still) glass.spin += delta;
      onLabels(blocks.layerPoints);
    }
  }, -1);

  // Takes over drawing, so that hidden scenes cost nothing.
  useFrame(() => {
    if (show.current) gl.render(scene, camera);
  }, 1);

  const look = LOOKS[theme];
  return (
    <>
      <directionalLight
        position={[-10, 22, 18]}
        intensity={look.key}
        castShadow={!small}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0015}
        shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-16, 16, 14, -14, 1, 70]} />
      </directionalLight>
      <primitive object={blocks.mesh} />
      <GlassStack theme={theme} side={blocks.side} small={small} pose={blocks.pose} glass={glass} />
    </>
  );
}

/** The one canvas of the page. HeroSection.tsx decides what it shows. */
export function HeroScene3D(props: SceneProps) {
  const [small] = useState(() => matchMedia("(max-width: 767px), (pointer: coarse)").matches);
  // Starts sharp. Devices that can't hold the frame rate get fewer pixels.
  const [sharpness, setSharpness] = useState(1);
  return (
    <Canvas
      dpr={[sharpness, sharpness * 2]}
      shadows={small ? false : "percentage"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: NeutralToneMapping }}
      camera={{ fov: FOV, near: 1, far: 120, position: [0, 0, DISTANCE] }}
      resize={{ scroll: false }}
      style={{ pointerEvents: "none" }}
    >
      <PerformanceMonitor onDecline={() => setSharpness((value) => Math.max(0.4, value * 0.75))}>
        <Scene {...props} small={small} />
      </PerformanceMonitor>
    </Canvas>
  );
}
