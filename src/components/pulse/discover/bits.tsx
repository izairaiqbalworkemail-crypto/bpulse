import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { type Capability, offerForCapability } from "@/content/capabilities";
import type { DiscoverFaq, DiscoverProblem } from "@/content/discover";
import { BrandMark } from "@/components/BrandMark";
import { technologyHref } from "@/content/knowledge";
import { studioKindLabel } from "@/content/products";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import {
  getProject,
  projectStatusLabel,
  type ProjectEntry,
} from "@/content/projects";
import { findSpecialist } from "@/content/specialists";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import s from "./d.module.css";

/** The one action on every discovery page, worded the same everywhere. */
export const ACTION = "Start a project";

/** What a study is, said once per page. */
export const STUDY_LINE =
  "Engineering studies describe a pattern, not a delivery for the company named.";

export const startHref = (capability?: Capability) =>
  capability ? `/start?capability=${capability.id}` : "/start";

/** "1 project" / "4 projects": counts are always derived, never typed. */
export function count(n: number, singular: string, plural = singular + "s") {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** Delay for the nth item of a staggered reveal. */
export const delay = (i: number, step = 90) =>
  ({ "--d": `${i * step}ms` }) as CSSProperties;

export const Arrow = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d="M3 10h14m-6-6 6 6-6 6" />
  </svg>
);

export function Cta({
  capability,
  light,
}: {
  capability?: Capability;
  light?: boolean;
}) {
  return (
    <Link
      href={startHref(capability)}
      className={light ? `${s.cta} ${s.ctaLight}` : s.cta}
    >
      <span>{ACTION}</span>
      <i aria-hidden="true">
        <Arrow />
      </i>
    </Link>
  );
}

export function Head({
  id,
  title,
  line,
  children,
}: {
  id: string;
  title: ReactNode;
  line?: string;
  children?: ReactNode;
}) {
  return (
    <header className={s.head} data-rv="">
      <div>
        <h2 id={id} className={s.h2}>
          {title}
        </h2>
        {line && <p className={s.sub}>{line}</p>}
      </div>
      {children}
    </header>
  );
}

/** A technology name as a chip. It links only when that technology has a page. */
export function TechChip({ name, note }: { name: string; note?: string }) {
  const href = technologyHref(name);
  const body = (
    <>
      <BrandMark name={name} size={26} />
      {name}
      {note && <small>{note}</small>}
    </>
  );
  return href ? (
    <Link href={href} className={s.chip}>
      {body}
    </Link>
  ) : (
    <span className={`${s.chip} ${s.chipQuiet}`}>{body}</span>
  );
}

const kindOf = (project: ProjectEntry) =>
  studioKindLabel(project.id, project.kind, projectStatusLabel[project.status]);

/** Up to three projects as large covers. The rest sit behind "Show all". */
export function Covers({ projects }: { projects: ProjectEntry[] }) {
  const shown = projects.slice(0, 3);
  const rest = projects.slice(3);
  return (
    <>
      <ul className={s.covers} data-n={shown.length}>
        {shown.map((project, i) => (
          <li key={project.id} data-rv="" style={delay(i)}>
            <Link href={`/work/${project.id}`} className={s.cover}>
              <span className={s.art} aria-hidden="true">
                <ProjectCover project={project} />
              </span>
              <span
                className={s.coverKind}
                data-studio={project.kind === "studio" || undefined}
              >
                {kindOf(project)}
              </span>
              <span className={s.coverName}>
                {project.name}
                <i aria-hidden="true">↗</i>
              </span>
              <span className={s.coverLine}>{project.scope}</span>
            </Link>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <details className={s.more}>
          <summary>Show all {projects.length} projects</summary>
          <ul className={s.chips}>
            {rest.map((project) => (
              <li key={project.id}>
                <Link href={`/work/${project.id}`} className={s.chip}>
                  {project.name}
                  <small>{kindOf(project)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/** Up to four portraits. A person here is matched or listed, never credited. */
export function People({ ids }: { ids: string[] }) {
  const people = ids.map(findSpecialist).filter((p) => p !== undefined);
  const shown = people.slice(0, 4);
  const rest = people.slice(4);
  return (
    <>
      <ul className={s.people} data-n={shown.length}>
        {shown.map((person, i) => (
          <li key={person.id} data-rv="" style={delay(i)}>
            <Link href={`/team/${person.id}`} className={s.person}>
              <span className={s.face}>
                <Portrait person={person} sizes="(max-width: 700px) 45vw, 300px" />
              </span>
              <strong>{person.name}</strong>
              <span>{person.role}</span>
            </Link>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <details className={s.more}>
          <summary>Show all {people.length} specialists</summary>
          <ul className={s.chips}>
            {rest.map((person) => (
              <li key={person.id}>
                <Link href={`/team/${person.id}`} className={s.chip}>
                  {person.name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/** The records a statement is drawn from, always with their status. */
export function Sources({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <p className={s.sources}>
      Described in{" "}
      {ids.map(getProject).map((project, i) => (
        <span key={project.id}>
          {i > 0 && ", "}
          <Link href={`/work/${project.id}`}>{project.name}</Link> (
          {projectStatusLabel[project.status].toLowerCase()})
        </span>
      ))}
    </p>
  );
}

/** The full pattern behind one point, closed until asked for. */
export function Pattern({
  item,
  label,
  withBody,
}: {
  item: DiscoverProblem;
  label: string;
  withBody?: boolean;
}) {
  return (
    <details className={s.fold}>
      <summary>{label}</summary>
      <div>
        {withBody && <p>{item.body}</p>}
        <p>{item.approach}</p>
        <Sources ids={item.projects} />
      </div>
    </details>
  );
}

export function Faq({ items }: { items: DiscoverFaq[] }) {
  return (
    <div className={s.faq} data-rv="" style={delay(1)}>
      <h3 className={s.faqLabel}>Questions</h3>
      {items.map((item) => (
        <details key={item.question} className={s.qa}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

/**
 * At most four questions, answered from the records so they cannot drift.
 * The first editorial question leads; the honesty answer always follows.
 */
export function faqFor(
  editorial: DiscoverFaq[],
  subject: string,
  projects: ProjectEntry[],
  capabilities: Capability[],
  listedBy = 0,
): DiscoverFaq[] {
  const studies = projects.filter((p) => p.kind === "practice");
  const own = projects.filter((p) => p.kind === "studio");
  const offer = capabilities[0] && offerForCapability(capabilities[0].id);
  const an = /^([aeiou]|LLM|AWS)/i.test(subject) ? "an" : "a";
  const items: DiscoverFaq[] = editorial.slice(0, 1);
  if (projects.length === 0)
    items.push({
      question: `Is there a published ${subject} project?`,
      answer: `Not yet. ${subject} appears in the published stack of ${count(
        listedBy,
        "specialist",
      )}, and no project in the catalog names it. This page describes general engineering practice, not a specific project.`,
    });
  else
    items.push({
      question: `Are the ${subject} projects here client work?`,
      answer:
        `${count(studies.length, "entry", "entries")} of the ${projects.length} ${
          studies.length === 1 ? "is an engineering study" : "are engineering studies"
        }. A study describes an engineering pattern. It does not establish that bpulse delivered work for the company named.` +
        (own.length
          ? ` ${own.map((p) => p.name).join(" and ")} ${
              own.length === 1 ? "is a studio project" : "are studio projects"
            }, built by the studio for its own use.`
          : ""),
    });
  items.push({
    question: "Who would work on a project like this?",
    answer:
      "The specialists shown are matched by discipline or by the stack they list. They are not credited on any project here, and this page says nothing about who is available. Scope is agreed in writing before any code.",
  });
  if (offer)
    items.push({
      question: `How does ${an} ${subject} project start?`,
      answer: `A suggested starting point is ${offer.name}: ${offer.price}, ${offer.meter.toLowerCase()}. ${offer.body}`,
    });
  return items.slice(0, 4);
}

/** The starting engagement as a ticket: published price, and the offer while it runs. */
function Ticket({ capability, now }: { capability: Capability; now: Date }) {
  const rung = offerForCapability(capability.id);
  const deal = offerPrice(rung.id, now);
  const launch = deal ? activeOffer(now) : null;
  const shown = deal ? deal.offer : rung.price;
  return (
    <Link href="/pricing" className={s.ticket}>
      <span className={s.ticketTop}>
        Starting engagement
        {launch && <b>{launch.percent}% off</b>}
      </span>
      <span className={s.ticketName}>{rung.name}</span>
      <span className={s.ticketMeter}>{rung.meter}</span>
      <i className={s.perf} aria-hidden="true" />
      <span className={s.ticketPrice} data-long={shown.length > 8 || undefined}>
        {deal && (
          <s>
            <span className="bp-sr">Published price </span>
            {deal.original}
          </s>
        )}
        <strong>{shown}</strong>
      </span>
      {launch && (
        <span className={s.ticketNote}>
          Launch offer until {offerEndLabel(launch)}
        </span>
      )}
      <span className="bp-sr">See all prices</span>
    </Link>
  );
}

/**
 * The closing band. With a capability: the suggested engagement as a price
 * ticket beside the questions. Without one: the action and the offer.
 */
export function Closing({
  capability,
  faq,
  now,
}: {
  capability?: Capability;
  faq?: DiscoverFaq[];
  now: Date;
}) {
  const rung = capability && offerForCapability(capability.id);
  const launch = activeOffer(now);
  const actions = (
    <div className={s.closeActions}>
      <Cta capability={capability} light />
      <Link href="/pricing" className={s.quiet}>
        See all prices ↗
      </Link>
    </div>
  );
  return (
    <section className={`${s.blue} ${s.band}`} aria-labelledby="start">
      <div className={`bp-shell ${s.close}`}>
        <div className={s.closeMain} data-rv="">
          <h2 id="start" className={s.h2}>
            {rung ? `Start with ${rung.name}.` : "Tell us what you are building."}
          </h2>
          {rung && <p className={s.sub}>{rung.body}</p>}
          {capability && <Ticket capability={capability} now={now} />}
          {rung && actions}
        </div>
        {!rung && (
          <div className={s.closeMain} data-rv="" style={delay(1)}>
            {launch && (
              <p className={s.offer}>
                <b>{launch.percent}% off</b>
                <span>
                  Launch offer on every paid engagement agreed in writing by{" "}
                  {offerEndLabel(launch)}.
                </span>
              </p>
            )}
            {actions}
          </div>
        )}
        {faq && faq.length > 0 && <Faq items={faq} />}
      </div>
    </section>
  );
}

/** The same action, kept in reach on a phone. */
export function MobileBar({
  label,
  capability,
}: {
  label: string;
  capability?: Capability;
}) {
  return (
    <div className={s.mbar}>
      <span>{label}</span>
      <Cta capability={capability} />
    </div>
  );
}
