"use client";

import { useInView, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import * as m from "framer-motion/m";
import { Fragment, useRef, type PointerEvent, type ReactNode } from "react";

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

/** Words fade in one after another as the passage enters the screen. */
export function FadeWords({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.45 });
  return (
    <span ref={ref} key={text}>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <m.span
            className="reveal"
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : undefined}
            transition={{ duration: 0.5, delay: i * 0.035 }}
          >
            {word}
          </m.span>
        </Fragment>
      ))}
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

export function SectionHeader({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="mb-12 grid gap-5 md:mb-16 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-16">
      <h2 className="display text-[clamp(2.25rem,5.2vw,4.25rem)]">
        <MaskedWords text={title} />
      </h2>
      <p className="max-w-[46ch] text-lg text-muted lg:justify-self-end">{intro}</p>
    </div>
  );
}
