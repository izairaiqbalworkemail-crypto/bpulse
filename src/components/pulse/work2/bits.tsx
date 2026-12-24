import Link from "next/link";
import { getCapability, offerForCapability } from "@/content/capabilities";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import {
  projectStatusLabel,
  type ProjectEntry,
} from "@/content/projects";
import { findSpecialist, getSpecialist } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { ProjectCover } from "../Poster";
import { Portrait } from "../Portrait";
import s from "./w2.module.css";

export const workHref = (id: string) => `/work/${id}`;
export const capabilityHref = (id: string) => `/missions/${id}`;

/** The one line that says what a study is. Once per page. */
export const STUDY_LINE =
  "A study describes an engineering pattern. It does not establish that bpulse delivered work for the company named.";

export const kindLabel = (p: ProjectEntry) =>
  p.kind === "studio"
    ? `Studio product · ${projectStatusLabel[p.status]}`
    : projectStatusLabel[p.status];

export function Arrow() {
  return (
    <span className="bp-btn-arrow" aria-hidden="true">
      →
    </span>
  );
}

/** A project as a large cover with its name and one line. */
export function CoverCard({
  project,
  className,
}: {
  project: ProjectEntry;
  className?: string;
}) {
  const studio = project.kind === "studio";
  return (
    <Link
      href={workHref(project.id)}
      className={className ? `${s.card} ${className}` : s.card}
    >
      <span className={s.cardArt}>
        <ProjectCover project={project} />
      </span>
      <span className={studio ? `${s.cardKind} ${s.cardKindStudio}` : s.cardKind}>
        {studio
          ? `Studio product · ${projectStatusLabel[project.status]}`
          : projectStatusLabel[project.status]}
      </span>
      <span className={s.cardName}>
        {project.name}
        <i aria-hidden="true">↗</i>
      </span>
      <span className={s.cardLine}>{project.scope}</span>
    </Link>
  );
}

const byCount = <T,>(items: T[]) => {
  const count = new Map<T, number>();
  for (const item of items) count.set(item, (count.get(item) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([item]) => item);
};

/**
 * Credits come only from the written contributions on the record. Everyone
 * else is a specialist whose discipline matches the work, and is labelled so.
 */
export function peopleForProject(p: ProjectEntry) {
  const credited = p.contributions.map((c) => ({
    person: getSpecialist(c.personId),
    line: c.line,
  }));
  const taken = new Set(credited.map((c) => c.person.id));
  const relevant = byCount(
    p.capabilities.flatMap((id) => getCapability(id).people),
  )
    .filter((id) => !taken.has(id))
    .map((id) => findSpecialist(id))
    .filter((person): person is Specialist => Boolean(person))
    .slice(0, credited.length ? 2 : 3);
  return { credited, relevant };
}

export function Crew({
  credited = [],
  relevant,
}: {
  credited?: { person: Specialist; line: string }[];
  relevant: Specialist[];
}) {
  const row = (person: Specialist, line: string) => (
    <li key={person.id}>
      <Link href={`/team/${person.id}`}>
        <Portrait person={person} sizes="72px" className={s.face} />
        <span>
          <strong>{person.name}</strong>
          <span className={s.crewRole}>{line}</span>
        </span>
      </Link>
    </li>
  );
  return (
    <div className={s.crew}>
      {credited.length > 0 && (
        <>
          <p className={s.crewLabel}>Credited on this project</p>
          <ul className={s.crewList} style={{ marginBottom: 28 }}>
            {credited.map((c) => row(c.person, c.line))}
          </ul>
        </>
      )}
      {relevant.length > 0 && (
        <>
          <p className={s.crewLabel}>Relevant specialists</p>
          <ul className={s.crewList}>
            {relevant.map((person) => row(person, person.role))}
          </ul>
        </>
      )}
    </div>
  );
}

/** The starting engagement: its name, its published price and the launch offer. */
export function Engage({ capabilityId }: { capabilityId: string }) {
  const rung = offerForCapability(capabilityId);
  const offer = activeOffer();
  const price = offerPrice(rung.id);
  return (
    <div className={s.engage}>
      <p className={s.engageName}>
        Start with {rung.name} · {rung.meter}
      </p>
      <p className={s.price}>
        {price ? (
          <>
            <span>{price.offer}</span>
            <s>
              <span className="bp-sr">Published price </span>
              {price.original}
            </s>
          </>
        ) : (
          <span>{rung.price}</span>
        )}
      </p>
      {offer && price ? (
        <p className={s.offerTag}>
          Launch offer · {offer.percent}% off until {offerEndLabel()}
        </p>
      ) : null}
    </div>
  );
}

/** Slim persistent action on a phone. */
export function MobileBar({ label, href, action }: { label: string; href: string; action: string }) {
  return (
    <div className={s.bar}>
      <span>{label}</span>
      <Link href={href} className="bp-btn bp-btn-pulse">
        {action}
      </Link>
    </div>
  );
}
