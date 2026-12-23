import Link from "next/link";
import { ProjectCover } from "../Poster";
import type { ProjectEntry } from "@/content/projects";

export function WorkCta({ query = "" }: { query?: string }) {
  return (
    <div className="bp-shell">
      <div className="study-cta">
        <h2 className="bp-display">What are you building?</h2>
        <Link className="bp-btn bp-btn-pulse" href={`/start${query}`}>
          Start a project <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
export function StudyLink({
  project,
  description,
}: {
  project: ProjectEntry;
  description?: string;
}) {
  return (
    <Link className="study-link" href={`/work/${project.id}`}>
      <span>
        <ProjectCover project={project} />
      </span>
      <div>
        <strong>{project.name}</strong>
        <p>{description ?? project.scope}</p>
      </div>
      <i aria-hidden="true">↗</i>
    </Link>
  );
}
