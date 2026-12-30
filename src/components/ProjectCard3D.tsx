"use client";

import { useInView, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import dynamic from "next/dynamic";
import { useEffect, useRef, type PointerEvent } from "react";
import type { PROJECTS } from "@/lib/projects";
import { MOCKUPS } from "./ProjectMockup";

const ProjectWidget = dynamic(() => import("./ProjectWidgets").then((file) => file.ProjectWidget), { ssr: false });

const SPRING = { stiffness: 170, damping: 20 };
const WIDGET_PLACES = {
  finops: { far: "-bottom-5 left-[6%]", near: "-right-1 top-[24%] md:-right-8" },
  klinika: { far: "-top-4 right-[8%]", near: "-bottom-6 -left-1 md:-left-8" },
  veloce: { far: "-top-6 left-[4%]", near: "-bottom-6 -right-1 md:-right-8" },
};

type ProjectCard3DProps = {
  project: (typeof PROJECTS)[number];
  /** -1 left, 0 in front, 1 right. */
  place: -1 | 0 | 1;
  /** The guided tour turns and lights the card by itself. */
  spotlight: boolean;
  onPress: () => void;
};

/**
 * A project as a glass panel with parts of its interface floating in front. The front one follows a
 * mouse pointer. The buttons below the stage do the same as pressing a card, so the card itself is
 * hidden from the keyboard and screen readers.
 */
export function ProjectCard3D({ project, place, spotlight, onPress }: ProjectCard3DProps) {
  const { id } = project;
  const Mockup = MOCKUPS[id];
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, margin: "600px 0px" });
  const front = place === 0;

  const pointerX = useSpring(0, SPRING);
  const pointerY = useSpring(0, SPRING);
  const lift = useSpring(0, SPRING);
  const rotateY = useTransform(pointerX, (x) => x * 10);
  const rotateX = useTransform(pointerY, (y) => y * -8);
  const farZ = useTransform(lift, [0, 1], [36, 70]);
  const nearZ = useTransform(lift, [0, 1], [70, 130]);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(0);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgb(255 255 255 / 0.3), rgb(255 255 255 / 0.06) 32%, transparent 58%)`;

  const move = (event: PointerEvent<HTMLElement>) => {
    if (reduced || !front || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    pointerX.set(x * 2 - 1);
    pointerY.set(y * 2 - 1);
    glareX.set(x * 100);
    glareY.set(y * 100);
    lift.set(1);
  };
  const reset = () => {
    pointerX.set(0);
    pointerY.set(0);
    lift.set(0);
  };

  useEffect(() => {
    if (!spotlight || reduced) return;
    lift.set(1);
    const started = performance.now();
    let frame = requestAnimationFrame(function sweep(now) {
      const angle = ((now - started) / 1000) * 2.6;
      pointerX.set(Math.sin(angle) * 0.95);
      pointerY.set(Math.cos(angle) * -0.6);
      glareX.set(50 + Math.sin(angle) * 45);
      glareY.set(35 - Math.cos(angle) * 25);
      frame = requestAnimationFrame(sweep);
    });
    return () => {
      cancelAnimationFrame(frame);
      [pointerX, pointerY, lift].forEach((value) => value.set(0));
    };
  }, [spotlight, reduced, pointerX, pointerY, lift, glareX, glareY]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-place={place}
      onClick={onPress}
      onPointerMove={move}
      onPointerLeave={reset}
      className="flow-card absolute inset-y-0 left-1/2 w-[min(82vw,700px)] cursor-pointer [perspective:1200px]"
    >
      <m.div className="relative h-full [transform-style:preserve-3d]" style={{ rotateX, rotateY }}>
        <div className={`glass absolute -inset-2 rounded-2xl transition-shadow duration-500 md:-inset-3 ${spotlight ? "lit" : ""}`} />
        <div className="absolute inset-0 overflow-hidden rounded-xl border border-line bg-surface shadow-[0_30px_60px_-20px_rgb(3_6_14/0.7)] [transform:translateZ(20px)]">
          {near && (
            <div inert className="h-full [&>div]:min-h-full">
              <Mockup />
            </div>
          )}
          <m.div className="pointer-events-none absolute inset-0" style={{ background: glare, opacity: lift }} />
        </div>
        {near &&
          (["far", "near"] as const).map((depth) => (
            <m.div
              key={depth}
              className={`pointer-events-none absolute transition-opacity duration-500 ${front ? "" : "opacity-0"} ${WIDGET_PLACES[id][depth]}`}
              style={{ z: depth === "far" ? farZ : nearZ }}
            >
              <div className="max-md:scale-[0.78]">
                <ProjectWidget id={id} depth={depth} />
              </div>
            </m.div>
          ))}
      </m.div>
    </div>
  );
}
