import { bookingUrl } from "@/content/booking";
import { getCapability } from "@/content/capabilities";
import { industryForProject, technologies, technologyHref } from "@/content/knowledge";
import { studioKindLabel } from "@/content/products";
import { projectStatusLabel, relatedProjects, type ProjectEntry } from "@/content/projects";
import { peopleForProject } from "../work2/bits";

export const workHref = (id: string) => `/work/${id}`;

/** One scheduling link when the owner has set it; the enquiry form otherwise. */
export const bookHref = (projectId: string) => bookingUrl ?? `/start?project=${projectId}`;

export const statusOf = (p: ProjectEntry) =>
  studioKindLabel(p.id, p.kind, projectStatusLabel[p.status]);

export type MapGroup = "people" | "stack" | "field" | "related";
export type MapTone = "person" | "credit" | "tech" | "industry" | "capability" | "project";

export type MapNode = {
  key: string;
  group: MapGroup;
  tone: MapTone;
  /** What this node is, in two or three words. */
  kind: string;
  name: string;
  /** One line about it, taken from the public record. */
  line: string;
  href?: string;
  /** The words on the link to its page. */
  open?: string;
  /** Shown in the full map; the rest appear when their group is chosen. */
  primary: boolean;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Every real connection of one project, in the order the map draws them. */
export function mapFor(p: ProjectEntry): MapNode[] {
  const crew = peopleForProject(p);
  const relevant = [...crew.relevant].sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
  const people: Omit<MapNode, "primary">[] = [
    ...crew.credited.map((c) => ({
      key: `person-${c.person.id}`,
      group: "people" as const,
      tone: "credit" as const,
      kind: "Credited on this project",
      name: c.person.name,
      line: c.line,
      href: `/team/${c.person.id}`,
      open: "Open profile",
    })),
    ...relevant.map((person) => ({
      key: `person-${person.id}`,
      group: "people" as const,
      tone: "person" as const,
      kind: "Relevant specialist",
      name: person.name,
      line: person.role,
      href: `/team/${person.id}`,
      open: "Open profile",
    })),
  ];

  const stack: Omit<MapNode, "primary">[] = p.technologies.map((name) => {
    const count = technologies.find((t) => t.name === name)?.projects.length ?? 1;
    const href = technologyHref(name);
    return {
      key: `tech-${name}`,
      group: "stack" as const,
      tone: "tech" as const,
      kind: "Technology",
      name,
      line:
        count > 1
          ? `On ${plural(count, "project record", "project records")}, including this one.`
          : "On this project's record.",
      href,
      open: href ? "See the technology" : undefined,
    };
  });

  const industry = industryForProject(p);
  const field: Omit<MapNode, "primary">[] = [
    ...(industry
      ? [
          {
            key: `industry-${industry.id}`,
            group: "field" as const,
            tone: "industry" as const,
            kind: "Industry",
            name: industry.short,
            line: `${plural(industry.projects.length, "project", "projects")} on record in ${industry.name.toLowerCase()}.`,
            href: industry.published ? industry.href : undefined,
            open: industry.published ? "See the industry" : undefined,
          },
        ]
      : []),
    ...p.capabilities.map(getCapability).map((c) => ({
      key: `cap-${c.id}`,
      group: "field" as const,
      tone: "capability" as const,
      kind: "Capability",
      name: c.need,
      line: c.involves,
      href: `/missions/${c.id}`,
      open: "See the service",
    })),
  ];

  const related: Omit<MapNode, "primary">[] = relatedProjects(p.id).map((item) => ({
    key: `project-${item.id}`,
    group: "related" as const,
    tone: "project" as const,
    kind: `Related · ${statusOf(item)}`,
    name: item.name,
    line: item.scope,
    href: workHref(item.id),
    open: "Open project",
  }));

  // Four of a kind at most in the full map.
  const cap = (items: Omit<MapNode, "primary">[], shown = 4): MapNode[] =>
    items.map((item, i) => ({ ...item, primary: i < shown }));
  return [...cap(people), ...cap(stack), ...cap(field), ...cap(related)];
}

/** The id behind a node key: "person-aneeb" gives "aneeb". */
export const idOf = (key: string) => key.slice(key.indexOf("-") + 1);
