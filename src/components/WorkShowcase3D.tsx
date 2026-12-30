"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { PROJECTS, type ProjectId } from "@/lib/projects";
import { useLanguage } from "@/providers/LanguageProvider";
import { Dialog } from "./Dialog";
import { SectionHeader } from "./kinetic";
import { ProjectCard3D } from "./ProjectCard3D";

const ProjectInspector = dynamic(() => import("./ProjectInspector").then((file) => file.ProjectInspector), {
  ssr: false,
  loading: () => <div className="h-[62svh]" />,
});

export function WorkShowcase3D() {
  const { t } = useLanguage();
  const [openId, setOpenId] = useState<ProjectId | null>(null);
  const open = PROJECTS.find((project) => project.id === openId);
  const close = () => setOpenId(null);

  return (
    <section id="work">
      <SectionHeader title={t.work.title} intro={t.work.intro} shape="browser" />
      <div className="border-t border-line bg-bg pb-24 pt-16 md:pb-32 md:pt-24">
        <ul className="shell grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-20 md:gap-y-28 lg:grid-cols-2">
          {PROJECTS.map((project, i) => (
            <ProjectCard3D key={project.id} project={project} wide={i === 0} onOpen={() => setOpenId(project.id)} />
          ))}
        </ul>
      </div>

      <Dialog
        wide
        open={Boolean(open)}
        onClose={close}
        title={open ? `${open.name} (${t.work.concept})` : ""}
        intro={open && t.work.items[open.id].kind}
        closeLabel={t.work.close}
      >
        {open && <ProjectInspector project={open} onClose={close} />}
      </Dialog>
    </section>
  );
}
