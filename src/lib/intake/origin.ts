import { capabilities } from "@/content/capabilities";
import { missionBySlug } from "@/content/missions";
import { findProject } from "@/content/projects";
import { findSpecialist } from "@/content/specialists";

/** Attribution is a reference to published content, never an assignment. */
export type EnquiryOrigin = Partial<
  Record<"person" | "project" | "capability" | "mission", string>
>;

export function resolveOrigin(input: unknown) {
  const params =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  const person =
    typeof params.person === "string"
      ? findSpecialist(params.person)
      : undefined;
  const project =
    typeof params.project === "string"
      ? findProject(params.project)
      : undefined;
  const capability = capabilities.find((item) => item.id === params.capability);
  const mission =
    typeof params.mission === "string"
      ? missionBySlug(params.mission)
      : undefined;
  const origin: EnquiryOrigin = {};
  const labels: string[] = [];
  if (person) {
    origin.person = person.id;
    labels.push(person.name);
  }
  if (project) {
    origin.project = project.id;
    labels.push(project.name);
  }
  if (capability) {
    origin.capability = capability.id;
    labels.push(capability.need);
  }
  if (mission) {
    origin.mission = mission.slug;
    labels.push(mission.name);
  }
  return labels.length ? { origin, referral: labels.join(" · ") } : undefined;
}

export type Referral = NonNullable<ReturnType<typeof resolveOrigin>>;
