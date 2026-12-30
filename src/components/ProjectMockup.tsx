import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ProjectId } from "@/lib/projects";

const loading = () => <div className="h-[400px] bg-surface" />;

/** The working interface of each project, loaded only when it is needed. */
export const MOCKUPS: Record<ProjectId, ComponentType> = {
  finops: dynamic(() => import("./WorkMockups").then((file) => file.FinOpsMockup), { loading }),
  klinika: dynamic(() => import("./WorkMockups").then((file) => file.KlinikaMockup), { loading }),
  veloce: dynamic(() => import("./WorkMockups").then((file) => file.VeloceMockup), { loading }),
};
