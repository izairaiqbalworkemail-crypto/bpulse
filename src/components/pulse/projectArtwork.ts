import type { ProjectEntry } from "@/content/projects";
import { projectImage } from "@/lib/project-image";

const editorial: Record<string, string> = {
  "dubizzle-motors": "motors",
  deepidv: "identity",
  sully: "care",
  "olx-mall": "parcel",
};

export function projectArtwork(project: ProjectEntry) {
  const cover = editorial[project.id];
  if (cover) return { src: `/projects/editorial/${cover}.webp`, editorial: true };
  return {
    src: project.image?.startsWith("/projects/") ? projectImage(project.image) : null,
    editorial: false,
  };
}
