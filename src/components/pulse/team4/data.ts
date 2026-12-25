import { needs } from "@/content/capabilities";
import { creditsFor, technologies, technologyHref } from "@/content/knowledge";
import { findProject, type ProjectEntry } from "@/content/projects";
import { expertiseGroups, expertiseOf } from "../people/directory-groups";
import { directory, discipline, portfolioFor } from "../people/portfolio";

/**
 * The team map's data. Everything here is read from the public records as
 * written: a person's own focus and stack, the needs in capabilities.ts and
 * the project links the directory already publishes. Nothing is scored.
 */

/** How a person is tied to a project: a written credit, or related reading. */
export type Tie = "credit" | "study" | "product";

export type MapPerson = {
  id: string;
  name: string;
  first: string;
  role: string;
  strengths: string[];
  stack: { name: string; href?: string }[];
  work: { id: string; tie: Tie }[];
};

export type MapProject = { id: string; name: string };

export type Mode = "need" | "skill" | "tech" | "project";

export type Lens = {
  key: string;
  mode: Mode;
  id: string;
  label: string;
  /** One line: what this group covers. */
  line: string;
  href?: string;
  hrefLabel?: string;
  skills: string[];
  people: string[];
  projects: { id: string; tie: Tie }[];
  /** Shown as a choice in the finder (the rest still resolve from the address). */
  listed: boolean;
};

const tieFor = (personIds: string[], project: ProjectEntry): Tie =>
  personIds.some((id) =>
    creditsFor(id).some((credit) => credit.project.id === project.id),
  )
    ? "credit"
    : project.kind === "practice"
      ? "study"
      : "product";

export const tieLabel: Record<Tie, string> = {
  credit: "Credit",
  study: "Study",
  product: "Studio product",
};

/** Short wording for the five buyer needs in capabilities.ts. */
const needLabel: Record<string, string> = {
  "new-product": "Build a new product",
  ai: "Put AI into production",
  existing: "Finish what is stuck",
  systems: "Untangle a hard problem",
  run: "Keep it running",
};

export function buildTeamMap() {
  const projectNames = new Map<string, string>();
  const portfolios = new Map(
    directory.map((person) => [person.id, portfolioFor(person)]),
  );

  const people: MapPerson[] = directory.map((person) => ({
    id: person.id,
    name: person.name,
    first: person.name.split(" ")[0] ?? person.name,
    role: discipline(person),
    strengths: person.focus.slice(0, 3),
    stack: person.stack.map((name) => ({ name, href: technologyHref(name) })),
    work: portfolios.get(person.id)!.map(({ project }) => {
      projectNames.set(project.id, project.name);
      return { id: project.id, tie: tieFor([person.id], project) };
    }),
  }));
  const order = new Map(people.map((person, index) => [person.id, index]));
  const known = (ids: string[]) =>
    ids.filter((id) => order.has(id)).sort((a, b) => order.get(a)! - order.get(b)!);

  const projectsOf = (ids: string[], group: string[]) =>
    ids.flatMap((id) => {
      const project = findProject(id);
      if (!project) return [];
      projectNames.set(project.id, project.name);
      return [{ id, tie: tieFor(group, project) }];
    });

  const lenses: Lens[] = [];

  for (const need of needs) {
    const group = known(need.people);
    lenses.push({
      key: "need:" + need.id,
      mode: "need",
      id: need.id,
      label: needLabel[need.id] ?? need.need,
      line: need.involves,
      href: need.href,
      hrefLabel: "See the service",
      skills: need.practice,
      people: group,
      projects: projectsOf(need.examples, group).slice(0, 5),
      listed: true,
    });
  }

  for (const group of expertiseGroups) {
    const members = directory.filter((p) => expertiseOf(p).includes(group.id));
    if (!members.length) continue;
    const ids = members.map((p) => p.id);
    const terms = new Set(group.terms.focus.map((t) => t.toLowerCase()));
    const stackTerms = new Set(group.terms.stack.map((t) => t.toLowerCase()));
    const skills = [
      ...new Set([
        ...members.flatMap((p) => p.focus.filter((f) => terms.has(f.toLowerCase()))),
        ...members.flatMap((p) => p.stack.filter((f) => stackTerms.has(f.toLowerCase()))),
      ]),
    ].slice(0, 4);
    const linked = [
      ...new Set(ids.flatMap((id) => portfolios.get(id)!.map((w) => w.project.id))),
    ];
    lenses.push({
      key: "skill:" + group.id,
      mode: "skill",
      id: group.id,
      label: group.label,
      line: `Placed here by their own published focus and stack: ${group.label}.`,
      skills,
      people: ids,
      projects: projectsOf(linked, ids).slice(0, 5),
      listed: true,
    });
  }

  for (const tech of technologies) {
    if (!tech.people.length) continue;
    const ids = known(tech.people);
    lenses.push({
      key: "tech:" + tech.name,
      mode: "tech",
      id: tech.name,
      label: tech.name,
      line: `The people who list ${tech.name} in their own stack.`,
      href: tech.published ? tech.href : undefined,
      hrefLabel: `More on ${tech.name}`,
      skills: [tech.name],
      people: ids,
      projects: projectsOf(
        tech.projects.map((p) => p.id),
        ids,
      ).slice(0, 5),
      listed: ids.length >= 2,
    });
  }

  for (const [id, name] of [...projectNames]) {
    const ids = people.filter((p) => p.work.some((w) => w.id === id)).map((p) => p.id);
    const project = findProject(id);
    if (!ids.length || !project) continue;
    lenses.push({
      key: "project:" + id,
      mode: "project",
      id,
      label: name,
      line: `The people linked to ${name}.`,
      href: "/work/" + id,
      hrefLabel: `Open ${name}`,
      skills: project.technologies.slice(0, 4),
      people: ids,
      projects: projectsOf([id], ids),
      listed: false,
    });
  }

  const projects: MapProject[] = [...projectNames].map(([id, name]) => ({ id, name }));
  return { people, lenses, projects };
}

export type TeamMap = ReturnType<typeof buildTeamMap>;
