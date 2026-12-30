"use client";

import { useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import { Fragment, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Shape } from "@/lib/scene/shapes";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Splits on spaces, and after hyphens so that long compounds can still wrap on phones. */
function splitWords(text: string) {
  return text.split(" ").map((word) => word.split(/(?<=-)/));
}

/** Each word rises out of its own mask. Plays on load, or when scrolled into view. */
export function MaskedWords({ text, onLoad = false, delay = 0 }: { text: string; onLoad?: boolean; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const play = onLoad || inView;
  let index = 0;

  return (
    <span ref={ref} key={text}>
      {splitWords(text).map((parts, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          {parts.map((part) => {
            const i = index++;
            return (
              <span key={i} className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] pr-[0.04em] -mr-[0.04em] align-top">
                <m.span
                  className="reveal inline-block"
                  initial={{ y: "115%" }}
                  animate={play ? { y: "0%" } : undefined}
                  transition={{ duration: 0.75, delay: delay + i * 0.06, ease: EASE }}
                >
                  {part}
                </m.span>
              </span>
            );
          })}
        </Fragment>
      ))}
    </span>
  );
}

/** Letters rise one after another when a heading scrolls into view. Words never break apart. */
export function MaskedLetters({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  let index = 0;

  return (
    <span ref={ref} key={text}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {splitWords(text).map((parts, w) => (
          <Fragment key={w}>
            {w > 0 && " "}
            {parts.map((part, p) => (
              <span
                key={p}
                className="-mb-[0.18em] inline-block overflow-hidden whitespace-nowrap pb-[0.18em] pr-[0.04em] -mr-[0.04em] align-top"
              >
                {Array.from(part).map((letter, l) => {
                  const i = index++;
                  return (
                    <m.span
                      key={l}
                      className="reveal inline-block"
                      initial={{ y: "115%", rotate: 8 }}
                      animate={inView ? { y: "0%", rotate: 0 } : undefined}
                      transition={{ duration: 0.6, delay: i * 0.022, ease: EASE }}
                    >
                      {letter}
                    </m.span>
                  );
                })}
              </span>
            ))}
          </Fragment>
        ))}
      </span>
    </span>
  );
}

/** Two stacked copies of a label. Hovering or focusing the parent `group` rolls one over the other. */
export function RollLabel({ children }: { children: string }) {
  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <span className="block transition-transform duration-300 ease-out group-hover:-translate-y-full group-focus-visible:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 block translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0 group-focus-visible:translate-y-0"
      >
        {children}
      </span>
    </span>
  );
}

/** Pulls its content slightly toward a mouse pointer. Touch input is left alone. */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * 0.14);
    y.set((event.clientY - box.top - box.height / 2) * 0.22);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <m.div className={className} style={{ x, y }} onPointerMove={move} onPointerLeave={reset}>
      {children}
    </m.div>
  );
}

/**
 * Section title with room for a picture made of blocks. The canvas in HeroSection.tsx sits behind the
 * page and looks for `data-shape`. The area stays see-through, everything below it is solid.
 */
export function SectionHeader({ title, intro, shape }: { title: string; intro?: string; shape: Shape }) {
  return (
    <div className="shell grid items-center gap-6 pb-14 pt-16 md:min-h-[min(78svh,680px)] md:grid-cols-[1.15fr_1fr] md:gap-12 md:py-16 lite:min-h-0 lite:grid-cols-1 lite:pb-12 lite:pt-24">
      <div className="max-md:order-2">
        <h2 className="display text-[clamp(2.5rem,6vw,5.25rem)]">
          <MaskedLetters text={title} />
        </h2>
        {intro && <p className="mt-5 max-w-[46ch] text-lg text-muted">{intro}</p>}
      </div>
      <div data-shape={shape} aria-hidden="true" className="h-[250px] md:h-[min(56svh,500px)] lite:hidden" />
    </div>
  );
}

/** A panel that swings up from lying flat as it enters the screen. It stands still while in use. */
export function Rise({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.62"] });
  const [flat, setFlat] = useState(true);
  useEffect(() => setFlat(document.documentElement.dataset.lite !== undefined), []);
  const rotateX = useTransform(scrollYProgress, [0, 1], [24, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
  return (
    <div ref={ref} className={className}>
      <m.div style={flat ? undefined : { rotateX, scale, transformPerspective: 1200, transformOrigin: "50% 0%" }}>{children}</m.div>
    </div>
  );
}

/** Leans toward a mouse pointer in 3D. Children can use `translateZ` to stand out. */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const rotateX = useSpring(useMotionValue(0), { stiffness: 180, damping: 20 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 180, damping: 20 });
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    rotateY.set(((event.clientX - box.left) / box.width - 0.5) * 14);
    rotateX.set((0.5 - (event.clientY - box.top) / box.height) * 10);
  };
  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
  };
  return (
    <div className={className} onPointerMove={move} onPointerLeave={reset}>
      <m.div className="h-full [transform-style:preserve-3d]" style={{ rotateX, rotateY, transformPerspective: 1000 }}>
        {children}
      </m.div>
    </div>
  );
}
