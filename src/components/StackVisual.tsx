"use client";

import * as m from "framer-motion/m";
import type { ReactNode } from "react";
import type { Dictionary } from "@/lib/translations";

type LayerId = keyof Dictionary["hero"]["layers"];

/** Top to bottom, the order in which the slabs sit in the drawing. */
const LAYERS: LayerId[] = ["interface", "payments", "logic", "data", "hosting"];

/** Which layers each deliverable in the hero ticker needs, in ticker order. */
const NEEDS: LayerId[][] = [
  ["interface", "logic", "data", "hosting"],
  ["interface", "payments", "logic", "data", "hosting"],
  ["interface", "hosting"],
  ["interface", "payments", "data", "hosting"],
];

const HALF_W = 173;
const HALF_H = 100;
const DEPTH = 16;
const CX = 180;

/** Line drawings on the top face, in a flat 200 by 200 plane that is then projected. */
const DETAILS: Record<LayerId, ReactNode> = {
  interface: (
    <>
      <path d="M24 24H176V176H24ZM24 52H176M38 38H40M50 38H52M62 38H64" />
      <path d="M44 74H116M44 90H96M44 118H156V158H44Z" />
    </>
  ),
  payments: <path d="M34 54H166V146H34ZM34 78H166M50 122H86M130 122H150" />,
  logic: <path d="M40 40H80V80H40ZM120 40H160V80H120ZM80 120H120V160H80ZM80 60H120M60 80V100H140V80M100 100V120" />,
  data: <path d="M32 44H168M32 72H168M32 100H168M32 128H168M32 156H168M70 44V156M126 44V156" />,
  hosting: <path d="M30 40H170V74H30ZM30 84H170V118H30ZM30 128H170V162H30ZM44 57H60M44 101H60M44 145H60" />,
};

function Slab({ y, lead, children }: { y: number; lead: boolean; children: ReactNode }) {
  const top = `M${CX} ${y - HALF_H} ${CX + HALF_W} ${y} ${CX} ${y + HALF_H} ${CX - HALF_W} ${y}Z`;
  const left = `M${CX - HALF_W} ${y} ${CX} ${y + HALF_H}V${y + HALF_H + DEPTH}L${CX - HALF_W} ${y + DEPTH}Z`;
  const right = `M${CX + HALF_W} ${y} ${CX} ${y + HALF_H}V${y + HALF_H + DEPTH}L${CX + HALF_W} ${y + DEPTH}Z`;
  return (
    <>
      <path d={left} fill={lead ? "#2563eb" : "var(--slab-left)"} />
      <path d={right} fill={lead ? "#1d4ed8" : "var(--slab-right)"} />
      <path d={top} fill={lead ? "#3b82f6" : "var(--slab-top)"} stroke={lead ? "#93c5fd" : "var(--slab-line)"} />
      <g
        transform={`matrix(.866 .5 -.866 .5 ${CX} ${y - HALF_H})`}
        fill="none"
        stroke={lead ? "#eff6ff" : "var(--slab-line)"}
        strokeWidth="2.5"
      >
        {children}
      </g>
    </>
  );
}

export function StackVisual({ active, labels }: { active: number; labels: Record<LayerId, string> }) {
  const needs = NEEDS[active] ?? NEEDS[0];
  return (
    <svg viewBox="0 0 540 560" className="block h-auto w-full" aria-hidden="true">
      {[...LAYERS].reverse().map((id, order) => {
        const y = 112 + LAYERS.indexOf(id) * 80;
        const on = needs.includes(id);
        const outline = `M${CX} ${y - HALF_H} ${CX + HALF_W} ${y} ${CX} ${y + HALF_H} ${CX - HALF_W} ${y}Z`;
        return (
          <m.g
            key={id}
            className="reveal"
            initial={{ y: -90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.25 + order * 0.11, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <path d={outline} fill="none" stroke="var(--slab-line)" strokeDasharray="5 7" opacity={on ? 0 : 0.55} />
            <m.g initial={false} animate={{ opacity: on ? 1 : 0, y: on ? 0 : -14 }} transition={{ duration: 0.45 }}>
              <Slab y={y} lead={id === "interface"}>
                {DETAILS[id]}
              </Slab>
            </m.g>
            <path d={`M${CX + HALF_W + 8} ${y}H${CX + HALF_W + 34}`} stroke="var(--slab-line)" />
            <circle
              cx={CX + HALF_W + 42}
              cy={y}
              r="5"
              fill={on ? "var(--ok)" : "none"}
              stroke={on ? "var(--ok)" : "var(--slab-line)"}
              strokeWidth="1.5"
            />
            <text x={CX + HALF_W + 56} y={y + 7} fontSize="20" fontWeight="560" fill={on ? "var(--ink)" : "var(--muted)"}>
              {labels[id]}
            </text>
          </m.g>
        );
      })}
    </svg>
  );
}
