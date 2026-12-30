"use client";

import { ArrowRight } from "lucide-react";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { SceneId } from "@/lib/stage/scenes";

type SceneProps = {
  scene: SceneId;
  id: string;
  /** Text colours: white on dark pictures, dark on bright ones, or those of the current theme. */
  tone?: "dark" | "light";
  first?: boolean;
  className?: string;
  children: ReactNode;
};

/** One screen of the page. Its text floats over the stage, without a box around it. */
export function Scene({ scene, id, tone, first, className = "", children }: SceneProps) {
  return (
    <section
      id={id}
      data-scene={scene}
      data-first={first ? "" : undefined}
      className="scene page-content"
      style={scene === "map" ? undefined : ({ "--still": `url(/stage/${scene}-2k.webp)` } as CSSProperties)}
    >
      <div data-theme={tone} className={`scene-panel text-ink ${className}`}>
        {children}
      </div>
    </section>
  );
}

/** A button without a box: a line of text with an arrow. */
export function TextButton({ children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`group inline-flex min-h-11 items-center gap-2.5 text-left text-base font-semibold leading-snug md:text-lg ${className}`}
    >
      <span className="border-b-2 border-current pb-0.5">{children}</span>
      <ArrowRight className="size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
    </button>
  );
}
