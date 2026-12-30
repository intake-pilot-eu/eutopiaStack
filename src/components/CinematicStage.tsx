"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Color, NoToneMapping } from "three";
import type { Theme } from "@/lib/scene/poland";
import { createComposite, type Look } from "@/lib/stage/composite";
import { createDirector, presence, type Cue, type Stop } from "@/lib/stage/director";
import { createPhoto, type Photo, type Tier } from "@/lib/stage/photo";
import { createPolandTechScene3D, type MapLabels } from "@/lib/stage/PolandTechScene3D";
import { PHOTOS, SCENE_IDS, type SceneId } from "@/lib/stage/scenes";

export type StageFrame = { cue: Cue; map: MapLabels | null; mapShows: number; pointer: { x: number; y: number } | null };
export type StageWords = Partial<Record<SceneId, Record<string, string>>>;
type StageProps = { theme: Theme; stops: Stop[]; words: StageWords; paused: boolean; onFrame: (frame: StageFrame) => void };

const MAP = SCENE_IDS.indexOf("map");
/** Scenes that keep their picture in memory, on either side of the current one. */
const REACH = 2;
const MONTHS = [62, 74, 58, 88, 79, 96].map((value) => value / 100);

function Stage({ theme, stops, words, paused, onFrame, small, glow }: StageProps & { small: boolean; glow: boolean }) {
  const { gl } = useThree();
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const portrait = size.width / size.height < 1.05;
  const low = size.height < 480;
  const short = portrait ? size.height < 720 : low;

  const parts = useMemo(() => {
    const photos = Object.fromEntries(Object.entries(PHOTOS).map(([id, config]) => [id, createPhoto(config, small)])) as Record<
      string,
      Photo
    >;
    return { photos, composite: createComposite(gl, small), director: createDirector() };
  }, [gl, small]);
  const map = useRef<ReturnType<typeof createPolandTechScene3D> | null>(null);

  useEffect(
    () => () => {
      Object.values(parts.photos).forEach((photo) => photo.dispose());
      parts.composite.dispose();
      map.current?.dispose();
      map.current = null;
    },
    [parts],
  );
  useEffect(() => map.current?.setTheme(theme), [theme]);
  useEffect(() => parts.composite.setSize(size.width, size.height, dpr), [parts, size, dpr]);

  // Words are drawn with the font of the page, so they wait for it.
  useEffect(() => {
    let current = true;
    const family = getComputedStyle(document.body).fontFamily;
    void Promise.allSettled([document.fonts.load(`700 40px ${family}`), document.fonts.ready]).then(() => {
      if (!current) return;
      for (const [id, photo] of Object.entries(parts.photos)) {
        const texts = Object.entries(words[id as SceneId] ?? {});
        // On small phones the list of steps needs the room, and on phones held sideways only the titles fit.
        const fitting = id === "process" ? texts.filter(() => !short) : low ? texts.slice(0, 1) : texts;
        photo.setWords(Object.fromEntries(fitting), family, portrait);
      }
      parts.photos.finance.setBars(portrait || low ? [] : MONTHS, [0.47, 0.66], [0.61, 0.69], [0.88, 0.92], 0.13, "#c5f04a");
    });
    return () => {
      current = false;
    };
  }, [parts, words, portrait, short, low]);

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

  const looks = useMemo(() => {
    const table = SCENE_IDS.map((id): Look => {
      if (id === "map")
        return {
          mist: new Color(theme === "dark" ? "#16233f" : "#dbe7f8"),
          shade: 0,
          bright: 0,
          side: 1,
          glow: theme === "dark" ? 0.34 : 0,
        };
      const { mist, shade, bright } = PHOTOS[id];
      return { mist: new Color(mist), shade, bright: bright ? 1 : 0, side: -1, glow: bright ? 0 : 0.34 };
    });
    return table;
  }, [theme]);

  const live = useRef({ time: 0, near: -1, started: 0 });
  useFrame((_, elapsed) => {
    const delta = Math.min(0.1, elapsed);
    const state = live.current;
    if (!paused) state.time += delta;
    const cue = parts.director.update(stops, delta);
    const main = cue.blend > 0.5 ? cue.to : cue.from;

    // Pictures near the visitor stay loaded, sharp ones only for the scene they are in.
    if (main !== state.near) {
      state.near = main;
      const large = size.width * dpr > 2300 && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) >= 8;
      const plain: Tier = portrait ? "tall" : "2k";
      SCENE_IDS.forEach((id, i) => {
        if (id === "map") return;
        const away = Math.abs(i - main);
        const photo = parts.photos[id];
        if (away <= REACH || i === cue.to) void photo.load(gl, large && !portrait && away <= 1 ? "4k" : plain, theme === "light");
      });
    }

    const pointer = mouse.current ?? { x: 0, y: 0 };
    let labels: MapLabels | null = null;
    [cue.from, cue.to].forEach((scene, i) => {
      if ((i === 0 && cue.blend > 0.999) || (i === 1 && cue.blend < 0.001)) return;
      const frame = {
        time: state.time,
        progress: cue.progress[scene],
        presence: cue.from === cue.to ? 1 : i ? cue.blend : 1 - cue.blend,
        delta,
        pointer,
        aspect: size.width / size.height,
        header: 72 / size.height,
      };
      const id = SCENE_IDS[scene];
      let shot;
      if (id === "map") {
        if (!map.current) {
          map.current = createPolandTechScene3D(gl, small);
          map.current.setTheme(theme);
        }
        labels = map.current.update(frame, { width: size.width, height: size.height, dpr, hover: Boolean(mouse.current) });
        shot = map.current;
      } else {
        shot = parts.photos[id];
        shot.update(frame);
      }
      gl.setRenderTarget(parts.composite.targets[i]);
      gl.render(shot.scene, shot.camera);
    });
    const [from, to] = [looks[cue.from], looks[cue.to]];
    parts.composite.render({ blend: cue.blend, time: state.time, from, to, glow });
    onFrame({
      cue,
      map: labels,
      mapShows: presence(cue, MAP),
      pointer: mouse.current && { x: ((pointer.x + 1) / 2) * size.width, y: ((1 - pointer.y) / 2) * size.height },
    });
  }, 1);

  // A change of theme or of the shape of the window needs other pictures.
  useEffect(() => {
    live.current.near = -1;
  }, [theme, portrait, dpr]);

  return null;
}

/** The one canvas of the page. StageLayer.tsx keeps it behind the text. */
export function CinematicStage(props: StageProps) {
  const [small] = useState(() => matchMedia("(max-width: 767px), (pointer: coarse)").matches);
  // Starts sharp. Devices that can't hold the frame rate lose the glow first, then some pixels.
  const [level, setLevel] = useState(small ? 1 : 0);
  const sharpness = [1, 1, 0.75, 0.55, 0.42][level];
  return (
    <Canvas
      dpr={[sharpness, sharpness * 2]}
      gl={{ antialias: false, depth: false, powerPreference: "high-performance", toneMapping: NoToneMapping }}
      resize={{ scroll: false }}
      style={{ pointerEvents: "none" }}
    >
      <PerformanceMonitor onDecline={() => setLevel((value) => Math.min(4, value + 1))}>
        <Stage {...props} small={small} glow={level === 0} />
      </PerformanceMonitor>
    </Canvas>
  );
}
