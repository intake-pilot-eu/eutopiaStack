"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { PROJECTS, type ProjectId } from "@/lib/projects";
import type { SceneId } from "@/lib/stage/scenes";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { Scene, TextButton } from "./Scene";

const ProjectInspector = dynamic(() => import("./ProjectInspector").then((file) => file.ProjectInspector), {
  ssr: false,
  loading: () => <div className="h-[62svh]" />,
});
const loading = () => <div className="min-h-[520px]" />;
const DEMOS = {
  clinic: dynamic(() => import("./IndustryDemos").then((file) => file.WaitingListDemo), { loading }),
  food: dynamic(() => import("./IndustryDemos").then((file) => file.DirectOrderDemo), { loading }),
  solar: dynamic(() => import("./IndustryDemos").then((file) => file.PriceRangeDemo), { loading }),
};
type DemoId = keyof typeof DEMOS;

const SCENES: { scene: SceneId; id: string; tone: "dark" | "light"; project?: ProjectId; demo?: DemoId }[] = [
  { scene: "finance", id: "work", tone: "dark", project: "finops" },
  { scene: "clinic", id: "clinic", tone: "light", project: "klinika", demo: "clinic" },
  { scene: "shop", id: "shop", tone: "dark", project: "veloce" },
  { scene: "restaurant", id: "restaurant", tone: "dark", demo: "food" },
  { scene: "solar", id: "solar", tone: "dark", demo: "solar" },
];

/** One scene for each kind of business we build for. The concept projects and the demos open in a window. */
export function WorkScenes() {
  const { t, lang } = useLanguage();
  const [open, setOpen] = useState<ProjectId | null>(null);
  const [demo, setDemo] = useState<DemoId | null>(null);
  const project = PROJECTS.find(({ id }) => id === open);
  const Demo = demo && DEMOS[demo];
  const copy = t.industries;
  const closeDemo = () => setDemo(null);

  return (
    <>
      {SCENES.map((item) => {
        const work = item.project && t.work.items[item.project];
        const industry = item.demo && copy[item.demo];
        const title = work ? work.industry : item.demo === "solar" ? copy.solar.short : industry!.name;
        return (
          <Scene key={item.scene} scene={item.scene} id={item.id} tone={item.tone}>
            <div className="shell scene-copy">
              <h2 className="stage-word display text-[clamp(2.4rem,6vw,5rem)]">{title}</h2>
              {work && item.project ? (
                <>
                  <p className="title text-[clamp(1.35rem,2.1vw,1.9rem)]">{PROJECTS.find(({ id }) => id === item.project)!.name}</p>
                  <p className="mt-2 max-w-[44ch] low:hidden text-[1.0625rem] leading-snug md:text-lg md:leading-snug">{work.summary}</p>
                  <p className="mt-3 flex flex-wrap gap-x-5 text-base font-semibold">
                    <span>{t.work.concept}</span>
                    <span className="text-ok">{work.sprint}</span>
                  </p>
                </>
              ) : (
                <p className="title max-w-[24ch] text-[clamp(1.35rem,2.1vw,1.9rem)] leading-tight!">{industry!.problem}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-x-8 gap-y-1">
                {item.project && (
                  <TextButton data-inspect={item.project} aria-haspopup="dialog" onClick={() => setOpen(item.project!)}>
                    {t.work.open}
                  </TextButton>
                )}
                {item.demo && (
                  <TextButton data-demo={item.demo} aria-haspopup="dialog" onClick={() => setDemo(item.demo!)}>
                    {copy.open}
                  </TextButton>
                )}
              </div>
            </div>
          </Scene>
        );
      })}

      <Dialog
        wide
        open={Boolean(project)}
        onClose={() => setOpen(null)}
        title={project ? `${project.name} (${t.work.concept})` : ""}
        intro={project && t.work.items[project.id].kind}
        closeLabel={t.work.close}
      >
        {project && <ProjectInspector key={project.id} project={project} onClose={() => setOpen(null)} />}
      </Dialog>
      <Dialog
        wide
        open={Boolean(demo)}
        onClose={closeDemo}
        title={demo ? copy[demo].name : ""}
        intro={demo && copy[demo].fix}
        closeLabel={t.work.close}
      >
        {Demo && (
          <>
            <div className="overflow-hidden rounded-xl border border-line">
              <Demo key={`${demo}${lang === "pl"}`} />
            </div>
            <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <p className="text-[0.9375rem] text-muted">{copy.note}</p>
              <Button
                variant="secondary"
                className="shrink-0"
                onClick={() => {
                  closeDemo();
                  // Closing gives focus and scrolling back to the page first.
                  requestAnimationFrame(() => document.getElementById("quote")?.scrollIntoView());
                }}
              >
                {copy.cta}
                <ArrowRight className="size-[18px]" aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
