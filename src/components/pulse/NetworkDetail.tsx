import Link from "next/link";
import type { needs } from "@/content/capabilities";
import { getProject } from "@/content/projects";
import { affiliationOf, getSpecialist } from "@/content/specialists";
import { contributionsOf } from "./people/data";
import type { Selection } from "./network";
import type { StartEnquiry } from "./useHomePath";

export function Legend() {
  return (
    <div className="bpx-key" aria-label="Connection key">
      <span>Relevant expertise</span>
      <span>Related study</span>
      <span>Verified contribution</span>
    </div>
  );
}

export function NetworkDetail({
  goal,
  pick,
  onStart,
  reset,
}: {
  goal: (typeof needs)[number];
  pick: Selection;
  onStart: StartEnquiry;
  reset: () => void;
}) {
  const person = pick.kind === "person" ? getSpecialist(pick.id) : null;
  const project = pick.kind === "project" ? getProject(pick.id) : null;
  const credits = person
    ? contributionsOf(person).map((c) => c.line)
    : project?.contributions.map(
        (c) => getSpecialist(c.personId).name + " · " + c.line
      );
  const href = person
    ? "/team/" + person.id
    : project
      ? "/work/" + project.id
      : goal.href;
  const title = person?.name ?? project?.name ?? goal.need;
  const text = person
    ? affiliationOf(person) + " · " + person.focus.slice(0, 3).join(", ")
    : project
      ? project.scope
      : goal.practice.slice(0, 3).join(" · ");
  return (
    <div className="bpx-summary">
      <div aria-live="polite" key={pick.kind + pick.id}>
        <h3>{title}</h3>
        <p>{text}</p>
        {credits?.map((line) => (
          <p key={line} className="bpx-credit">
            {line}
          </p>
        ))}
      </div>
      <div className="bpx-summary-links">
        {pick.kind !== "need" && (
          <button type="button" onClick={reset}>
            Reset
          </button>
        )}
        <Link href={href}>
          {person
            ? "View profile"
            : project
              ? "Full case study"
              : "How it works"}{" "}
          <span aria-hidden>↗</span>
        </Link>
        <button
          type="button"
          className="bp-btn bp-btn-pulse"
          onClick={() =>
            onStart(
              person
                ? { person: person.id }
                : project
                  ? { project: project.id }
                  : undefined
            )
          }
        >
          {person
            ? "Discuss expertise"
            : project
              ? "Discuss similar work"
              : "Get a free review"}{" "}
          <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}
