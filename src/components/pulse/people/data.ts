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

export { socialLinks } from "@/content/specialists";
