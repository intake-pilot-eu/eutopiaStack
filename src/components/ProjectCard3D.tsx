"use client";

import { useInView, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import { Rotate3d } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, type PointerEvent } from "react";
import type { PROJECTS } from "@/lib/projects";
import { useLanguage } from "@/providers/LanguageProvider";
import { MOCKUPS } from "./ProjectMockup";

const ProjectWidget = dynamic(() => import("./ProjectWidgets").then((file) => file.ProjectWidget), { ssr: false });

const SPRING = { stiffness: 170, damping: 20 };
const WIDGET_PLACES = {
  finops: { far: "-bottom-5 left-[6%]", near: "-right-2 top-[24%] md:right-1" },
  klinika: { far: "-top-4 right-[8%]", near: "-bottom-6 -left-2 md:-left-5" },
  veloce: { far: "-top-8 left-[4%]", near: "-bottom-6 -right-2 md:-right-5" },
};

type ProjectCard3DProps = { project: (typeof PROJECTS)[number]; wide?: boolean; onOpen: () => void };

/**
 * A project as a real object: a base plate, the interface above it, and parts of the interface
 * floating higher still. It follows a mouse pointer, and turns gently with the scroll on touch screens.
 */
export function ProjectCard3D({ project, wide = false, onOpen }: ProjectCard3DProps) {
  const { t } = useLanguage();
  const { id, name } = project;
  const copy = t.work.items[id];
  const Mockup = MOCKUPS[id];
  const reduced = useReducedMotion();

  const ref = useRef<HTMLLIElement>(null);
  const near = useInView(ref, { once: true, margin: "600px 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  const pointerX = useSpring(0, SPRING);
  const pointerY = useSpring(0, SPRING);
  const lift = useSpring(0, SPRING);
  const rest = wide ? -9 : id === "klinika" ? 8 : -8;
  const rotateY = useTransform(() => (reduced ? 0 : rest * (1 - lift.get()) + pointerX.get() * 11));
  const rotateX = useTransform(() => (reduced ? 0 : (12 - scrollYProgress.get() * 18) * (1 - lift.get()) - pointerY.get() * 9));
  const farZ = useTransform(lift, [0, 1], [48, 78]);
  const nearZ = useTransform(lift, [0, 1], [84, 140]);

  const glareX = useMotionValue(50);
  const glareY = useMotionValue(0);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgb(255 255 255 / 0.34), rgb(255 255 255 / 0.07) 32%, transparent 58%)`;

  const move = (event: PointerEvent<HTMLElement>) => {
    if (reduced || event.pointerType !== "mouse") return;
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

  return (
    <li
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      className={`group relative ${wide ? "lg:col-span-2 lg:grid lg:grid-cols-[1.75fr_1fr] lg:items-center lg:gap-16" : ""}`}
    >
      <div aria-hidden="true" className="[perspective:1200px]">
        <m.div className="relative [transform-style:preserve-3d]" style={{ rotateX, rotateY }}>
          <div className="slab absolute -inset-2.5 rounded-2xl border border-line bg-surface md:-inset-4" />
          <div className="relative h-[290px] [transform:translateZ(34px)] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_30px_50px_-20px_rgb(3_6_14/0.6)] md:h-[400px]">
            {near && (
              <div inert>
                <Mockup />
              </div>
            )}
            <m.div className="pointer-events-none absolute inset-0" style={{ background: glare, opacity: lift }} />
          </div>
          {near &&
            (["far", "near"] as const).map((depth) => (
              <m.div
                key={depth}
                className={`pointer-events-none absolute ${WIDGET_PLACES[id][depth]}`}
                style={{ z: depth === "far" ? farZ : nearZ }}
              >
                <div className="max-md:scale-[0.82]">
                  <ProjectWidget id={id} depth={depth} />
                </div>
              </m.div>
            ))}
        </m.div>
      </div>

      <div className={wide ? "mt-14 lg:mt-0" : "mt-14"}>
        <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="rounded-md border border-field px-2.5 py-0.5 font-semibold">{t.work.concept}</span>
          <span className="text-muted">{copy.industry}</span>
        </p>
        <h3 className="title text-[clamp(1.7rem,2.8vw,2.4rem)]">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onOpen}
            className="text-left after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-offset-8 focus-visible:after:outline-accent"
          >
            {name}
            <span className="sr-only">. {t.work.open}</span>
          </button>
        </h3>
        <p className="mt-2 text-lg leading-snug text-muted">{copy.kind}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.9375rem]">
          <span className="font-semibold text-ok">{copy.sprint}</span>
          <span className="text-muted">{copy.type}</span>
        </div>
        <p aria-hidden="true" className="mt-5 inline-flex items-center gap-2 font-semibold text-accent">
          <Rotate3d className="size-5 transition-transform duration-500 group-hover:rotate-180" />
          {t.work.open}
        </p>
      </div>
    </li>
  );
}
