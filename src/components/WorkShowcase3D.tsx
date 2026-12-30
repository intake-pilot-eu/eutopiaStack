"use client";

import { ChevronLeft, ChevronRight, Rotate3d } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "@/lib/projects";
import { useTour } from "@/lib/tour";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { IndustryPicker } from "./IndustryPicker";
import { SectionTitle } from "./kinetic";
import { ProjectCard3D } from "./ProjectCard3D";

const ProjectInspector = dynamic(() => import("./ProjectInspector").then((file) => file.ProjectInspector), {
  ssr: false,
  loading: () => <div className="h-[62svh]" />,
});

const SWIPE = 45; // pixels
const ARROW = "glass grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:border-accent";

/** One project in front and its neighbours turned away at the sides, all standing in front of Warsaw. */
export function WorkShowcase3D() {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const { stage, step: spotlight } = useTour();
  const showing = stage === 2 && spotlight >= 0;
  const count = PROJECTS.length;

  // The guided tour brings the projects to the front one by one.
  useEffect(() => {
    if (showing) setIndex(spotlight);
  }, [showing, spotlight]);

  const project = PROJECTS[index];
  const copy = t.work.items[project.id];
  const step = (by: number) => setIndex((current) => (current + by + count) % count);

  return (
    <section id="work" data-view="work" className="py-16 md:py-20">
      <div className="shell">
        <SectionTitle title={t.work.title} intro={t.work.intro} className="md:text-center md:[&>p]:mx-auto md:[&>p]:max-w-none" />
      </div>

      <div
        className="relative mx-auto mt-10 h-[310px] max-w-[1440px] touch-pan-y md:mt-12 md:h-[430px]"
        onTouchStart={(event) => {
          touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }}
        onTouchEnd={(event) => {
          if (!touch.current) return;
          const x = event.changedTouches[0].clientX - touch.current.x;
          const y = event.changedTouches[0].clientY - touch.current.y;
          if (Math.abs(x) > SWIPE && Math.abs(x) > Math.abs(y) * 1.5) step(x < 0 ? 1 : -1);
        }}
      >
        {PROJECTS.map((item, i) => {
          const away = (i - index + count) % count;
          const place = away === 0 ? 0 : away === 1 ? 1 : -1;
          return (
            <ProjectCard3D
              key={item.id}
              project={item}
              place={place}
              spotlight={showing && place === 0}
              onPress={() => (place === 0 ? setOpen(true) : setIndex(i))}
            />
          );
        })}
      </div>

      <div className="shell mt-9 flex flex-col items-center text-center">
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:gap-4">
          <button type="button" className={ARROW} aria-label={t.work.previous} onClick={() => step(-1)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <div role="group" aria-label={t.work.title} className="glass flex rounded-full p-1">
            {PROJECTS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className="min-h-10 rounded-full px-2.5 text-[0.8125rem] font-semibold leading-tight text-muted transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg sm:px-5 sm:text-base"
              >
                {item.name}
              </button>
            ))}
          </div>
          <button type="button" className={ARROW} aria-label={t.work.next} onClick={() => step(1)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="glass mt-4 flex w-full max-w-[860px] flex-col items-center gap-4 rounded-2xl p-5 md:flex-row md:justify-between md:text-left">
          <div aria-live="polite">
            <p className="title text-xl">{copy.kind}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 max-md:justify-center">
              <span className="rounded-md border border-field px-2.5 py-0.5 text-sm font-semibold">{t.work.concept}</span>
              <span className="font-semibold text-ok">{copy.sprint}</span>
            </p>
          </div>
          <Button className="shrink-0" aria-haspopup="dialog" data-inspect="" onClick={() => setOpen(true)}>
            <Rotate3d className="size-5" aria-hidden="true" />
            {t.work.open}
          </Button>
        </div>
      </div>

      <IndustryPicker />

      <Dialog
        wide
        open={open}
        onClose={() => setOpen(false)}
        title={`${project.name} (${t.work.concept})`}
        intro={copy.kind}
        closeLabel={t.work.close}
      >
        <ProjectInspector project={project} onClose={() => setOpen(false)} />
      </Dialog>
    </section>
  );
}
