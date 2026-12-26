import type { ProjectEntry } from "@/content/projects";
import { projectImage } from "@/lib/project-image";

/**
 * A project's cover.
 *
 * The recovered image where one exists, and a toned plate of the project's
 * initials where it does not. Never a hole, and never a broken frame: a
 * project with no image is marked, not left blank.
 *
 * The tone is decided by the project's id alone, so a project looks the same
 * wherever its cover is shown and never changes between visits.
 */

const TONES = ["blue", "mint", "coral", "mist", "graphite"] as const;

function toneOf(id: string) {
  let h = 3;
  for (const char of id) h = (h * 13 + char.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function ProjectArt({
  project,
  className,
  alt,
  priority = false,
}: {
  project: ProjectEntry;
  className?: string;
  alt?: string;
  /** The cover that paints first on a page: load it now, not on scroll. */
  priority?: boolean;
}) {
  const cls = className ? `bp-project-art ${className}` : "bp-project-art";
  if (!project.image) {
    return (
      <span
        className={`${cls} bp-project-mark bp-project-mark-${toneOf(project.id)}`}
        aria-hidden="true"
      >
        {initialsOf(project.name)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={projectImage(project.image)}
      alt={alt || `${project.name} project cover`}
      className={`${cls} bp-project-img`}
      style={{ objectFit: project.imageFit ?? "cover" }}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
    />
  );
}