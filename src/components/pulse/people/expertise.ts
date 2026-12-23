import { capabilities } from "@/content/capabilities";
import type { Specialist } from "@/content/types";

/** Directory filters and profile links use exactly the same membership. */
export function expertiseOf(person: Specialist) {
  return capabilities.filter((item) => item.people.includes(person.id));
}
