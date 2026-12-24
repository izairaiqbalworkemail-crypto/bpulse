import { getProject, type ProjectEntry } from "@/content/projects";
import type { Lot } from "@/content/types";
import { ProjectArt } from "./ProjectArt";
import { ProjectIllustration } from "./work/ProjectIllustration";

export function ProjectCover({
  project,
  priority,
}: {
  project: ProjectEntry;
  priority?: boolean;
}) {
  // The archived Clearance screenshot shows an access error.
  if (!project.image || project.id==="clearance") return <ProjectIllustration project={project} />;
  return (
    <span className="bp-image-frame" data-project={project.id}>
      <ProjectArt project={project} priority={priority} />
    </span>
  );
}

export function Poster({ lot }: { lot: Lot }) {
  return <ProjectCover project={getProject(lot.slug)} />;
}
