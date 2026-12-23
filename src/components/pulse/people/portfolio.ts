import { getProject } from "@/content/projects";
import { specialists } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { contributionsOf } from "./data";

export const directory = [...specialists].sort((a, b) =>
  a.name.localeCompare(b.name, "en")
);

// Hand-picked reading for each discipline. Only contributionsOf can assign a credit.
const reading: Record<string, string[]> = {
  aleena: ["dubizzle-motors", "myusta", "mythos-archive"],
  aneeb: ["clearance"],
  fizza: ["olx-mall", "wearmeout", "fullscript"],
  hamza: ["deepidv", "olx-mall", "sully"],
  hassan: ["nexacare", "fullscript", "minio"],
  kamran: ["background-workers", "minio", "fullscript"],
  madiha: ["sba504", "evidero"],
  mehak: ["deepidv", "sully", "clearance"],
  moiz: ["fullscript", "dubizzle-motors", "sully"],
  najiullah: ["myusta", "clearance", "wearmeout"],
  zaira: ["sully", "deepidv", "olx-mall"],
};

export function portfolioFor(person: Specialist) {
  const credits = contributionsOf(person);
  return [
    ...credits.map(({ project, line }) => ({ project, credit: line })),
    ...(reading[person.id] ?? [])
      .filter((id) => !credits.some(({ project }) => project.id === id))
      .map((id) => ({ project: getProject(id), credit: null })),
  ];
}

export function discipline(person: Specialist) {
  return person.role.replace("Founder · ", "").replace("Independent ", "");
}
