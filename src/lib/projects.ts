import type { Tier } from "./tier";

export type ProjectId = "finops" | "klinika" | "veloce";

/** `tier` is the package that the project inspector hands to the quote builder. */
export const PROJECTS: { id: ProjectId; name: string; stack: string; tier: Tier }[] = [
  { id: "finops", name: "FinOps Flow", stack: "Next.js, TypeScript, PostgreSQL", tier: { track: "app", addons: [] } },
  {
    id: "klinika",
    name: "Klinika Wilanów",
    stack: "Next.js, TypeScript, Headless CMS",
    tier: { track: "business", addons: ["localization", "booking"] },
  },
  { id: "veloce", name: "Veloce Gear EU", stack: "Next.js, TypeScript, Stripe", tier: { track: "store", addons: ["payments"] } },
];
