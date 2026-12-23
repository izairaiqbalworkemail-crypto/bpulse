import { needs as capabilities } from "@/content/capabilities";
import { getSpecialist } from "@/content/specialists";
import { getProject } from "@/content/projects";
import { portfolioFor } from "./people/portfolio";

export type Kind = "need" | "person" | "project";
export type Selection = { kind: Kind; id: string };

export const personIds = [
  ...new Set(capabilities.flatMap((item) => item.people)),
];
const relatedWork: Record<string, string[]> = Object.fromEntries(
  personIds.map((id) => [
    id,
    portfolioFor(getSpecialist(id)).map(({ project }) => project.id),
  ])
);
export const pool = [...new Set(Object.values(relatedWork).flat())];

// Randomize once per visit after hydration. Keep rows fixed as the pointer
// crosses into the project column, including while the user follows a link.
export function shuffle() {
  const order = [...pool];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
export function rowsFor(
  source: Selection,
  order: string[],
  focused = false,
  align = true
) {
  const relevant =
    source.kind === "person"
      ? relatedWork[source.id]
      : (capabilities.find((n) => n.id === source.id)?.examples ?? []);
  const credits =
    source.kind === "person"
      ? relevant.filter((id) =>
          getProject(id).contributions.some((c) => c.personId === source.id)
        )
      : [];
  const ranked = [
    ...new Set([
      ...credits,
      ...order.filter((id) => relevant.includes(id)),
      ...order,
    ]),
  ];
  const visible = ranked.slice(
    0,
    focused ? relevant.length : Math.max(9, relevant.length)
  );
  // Centre a study on the matching rows. Break ties with the visit's shuffled order.
  if (focused && align && source.kind === "need") {
    const members = capabilities.find((n) => n.id === source.id)?.people ?? [];
    const center = (slug: string) => {
      const rows = members.flatMap((id, i) =>
        relatedWork[id].includes(slug) ? [i] : []
      );
      return rows.reduce((sum, i) => sum + i, 0) / Math.max(rows.length, 1);
    };
    visible.sort((a, b) => center(a) - center(b));
  }
  return visible;
}

type Edge = {
  from: string;
  to: string;
  kind: "expertise" | "credit" | "study";
};

// Only a named contribution in the public register can mark a personal credit.
function evidenceEdge(person: string, project: string): Edge {
  const credited = getProject(project).contributions.some(
    (c) => c.personId === person
  );
  return {
    from: `person:${person}`,
    to: `project:${project}`,
    kind: credited ? "credit" : "study",
  };
}

export function resolve(pick: Selection) {
  const needs = new Set<string>();
  const people = new Set<string>();
  const projects_ = new Set<string>();
  const edges: Edge[] = [];

  if (pick.kind === "need") {
    const need = capabilities.find((item) => item.id === pick.id);
    if (need) {
      needs.add(need.id);
      const evidence = need.examples;
      evidence.forEach((slug) => projects_.add(slug));
      for (const id of need.people) {
        people.add(id);
        edges.push({
          kind: "expertise",
          from: `need:${need.id}`,
          to: `person:${id}`,
        });
        for (const slug of relatedWork[id] ?? []) {
          if (evidence.includes(slug)) edges.push(evidenceEdge(id, slug));
        }
      }
    }
  }

  if (pick.kind === "person") {
    people.add(pick.id);
    for (const need of capabilities) {
      if (need.people.includes(pick.id)) {
        needs.add(need.id);
        edges.push({
          kind: "expertise",
          from: `need:${need.id}`,
          to: `person:${pick.id}`,
        });
      }
    }
    for (const slug of relatedWork[pick.id] ?? []) {
      projects_.add(slug);
      edges.push(evidenceEdge(pick.id, slug));
    }
  }

  if (pick.kind === "project") {
    projects_.add(pick.id);
    for (const id of personIds) {
      if ((relatedWork[id] ?? []).includes(pick.id)) {
        people.add(id);
        edges.push(evidenceEdge(id, pick.id));
      }
    }
    for (const need of capabilities) {
      if (need.examples.includes(pick.id)) {
        needs.add(need.id);
        for (const id of need.people) {
          if (people.has(id))
            edges.push({
              kind: "expertise",
              from: `need:${need.id}`,
              to: `person:${id}`,
            });
        }
      }
    }
  }

  return { needs, people, projects: projects_, edges };
}
