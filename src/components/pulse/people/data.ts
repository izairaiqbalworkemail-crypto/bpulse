import { projectsForPerson } from "@/content/projects";
import type { Specialist } from "@/content/types";

export function firstNameOf(person: Specialist) {
  return person.name.split(" ")[0] ?? person.name;
}

/** A shared technology or employer is never sufficient for a personal credit. */
export function contributionsOf(person: Specialist) {
  return projectsForPerson(person.id).flatMap((project) => {
    const credit = project.contributions.find(
      (item) => item.personId === person.id
    );
    return credit ? [{ project, line: credit.line }] : [];
  });
}

export function socialLinks(person: Specialist) {
  return [
    { label: "LinkedIn", url: person.linkedin },
    { label: "GitHub", url: person.github },
    { label: "Upwork", url: person.upwork },
  ].filter((item): item is { label: string; url: string } =>
    Boolean(item.url?.startsWith("https://"))
  );
}
