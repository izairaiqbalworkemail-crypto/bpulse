import { affiliationOf } from "@/content/specialists";
import Link from "next/link";
import { products, productPath } from "@/content/products";
import { ProductMark } from "../products/identity";
import { ProductStudy } from "./ProductStudy";
import { Directory } from "./Directory";
import { Trail } from "@/components/Trail";
import { Portrait } from "../Portrait";
import { ApplyForm, RoleRows } from "./Apply";
import { StudioPass } from "./StudioPass";
import ui from "./studio.module.css";
import { Stepper } from "./Stepper";
import { commitments, heroFacts, steps, submitNote, team, workFacts, type Role } from "./data";
import s from "./c5.module.css";

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/* ── 1. Hero ─────────────────────────────────────────────────────────────── */
export function Hero({
  title,
  sentence,
  open,
  loaded,
}: {
  title: string;
  sentence: string;
  open: boolean;
  loaded: boolean;
}) {
  const lastWord = title.lastIndexOf(" ") + 1;
  return (
    <header className={ui.hero}>
      <div className={ui.wrap}>
        <Trail items={[{ name: "Careers" }]} path="/careers" />
        <div className={ui.intro}>
          <h1>
            {title.slice(0, lastWord)}
            <span>
              {title.slice(lastWord)}
              <svg viewBox="0 0 320 16" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 12C87 -1 216 3 317 10" pathLength="1" />
              </svg>
            </span>
          </h1>
          <p>{sentence}</p>
          <div className={ui.actions}>
            {open ? (
              <a href="#roles" className={ui.primary}>
                View open roles <Arrow />
              </a>
            ) : (
              <Link href="/contact" className={ui.primary}>
                Contact the studio <Arrow />
              </Link>
            )}
            <a href="#process" className={ui.textLink}>
              How we hire <Arrow />
            </a>
          </div>
          {!open && (
            <p className={ui.availability}>
              {loaded ? "There are no open roles today." : "Open roles are temporarily unavailable."}
            </p>
          )}
        </div>
        <div className={ui.art}>
          <StudioPass facts={heroFacts} />
        </div>
      </div>
    </header>
  );
}

export function Roles({ roles }: { roles: Role[] | null }) {
  const open = roles?.filter((role) => role.status === "open") ?? [];

  return (
    <section id="roles" className={ui.jobs} aria-labelledby="roles-title">
      <div className={ui.wrap}>
        <div className={ui.heading}>
          <h2 id="roles-title">Open roles{roles && <span className={ui.count}>{open.length}</span>}</h2>
          <Link prefetch={false} className={ui.textLink} href="/careers/application">
            Check application <Arrow />
          </Link>
        </div>
        {roles && roles.length > 0 && <RoleRows roles={roles} />}
        {!open.length && (
          <p role="status" className={ui.empty}>
            {roles
              ? "We’ll post new openings here."
              : "We couldn’t load the roles. Please try again later."}{" "}
            <Link href="/contact">Contact the studio</Link>
          </p>
        )}
      </div>
    </section>
  );
}

const decisions: Record<string, { view: string; detail: string }> = {
  relay: {
    view: "home",
    detail:
      "Relay drafts a reply using the history of a lead. The person handling the conversation can edit it and decides when to send it.",
  },
  kept: {
    view: "home",
    detail:
      "Kept shows the original client request beside the team’s weekly plan. Anyone can check what shipped and what’s still blocked.",
  },
  clipdesk: {
    view: "screens",
    detail:
      "Clipdesk turns audience research into a video script. The models that draft each scene run on the creator’s own Mac.",
  },
  perkly: {
    view: "extension",
    detail:
      "Perkly shows a writer how to improve a prompt while they’re typing. They can compare versions before using a suggestion.",
  },
};

export function HowWeWork() {
  return (
    <section id="work" className={ui.work} aria-labelledby="work-title">
      <div className={ui.wrap}>
        <div className={ui.heading}>
          <h2 id="work-title">What we build</h2>
          <Link className={ui.textLink} href="/products">
            All products <Arrow />
          </Link>
        </div>
        <ProductStudy
          studies={products.map((product) => {
            const decision = decisions[product.slug];
            return {
              slug: product.slug,
              name: product.name,
              href: productPath(product.slug),
              image: product.views.find((v) => v.id === decision?.view) ?? product.views[0],
              mark: <ProductMark slug={product.slug} />,
              detail: decision?.detail ?? product.spotlight.summary,
            };
          })}
        />
        <div className={ui.principles}>
          <div>
            <h3>How we work</h3>
            <div className={ui.more}>
              <Link href="/how-it-works">
                Project process <Arrow />
              </Link>
              <Link href="/work">
                Engineering studies <Arrow />
              </Link>
              <Link href="/lab">
                Proof lab <Arrow />
              </Link>
            </div>
          </div>
          <div>
            {workFacts.map((fact) => (
              <details key={fact.id}>
                <summary>{fact.title}</summary>
                <p>{fact.body}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Team() {
  // Lead with the founder and current network, keeping historical profiles labelled.
  const rank = (person: (typeof team)[number]) => {
    if (["Past association", "Proposed collaboration"].includes(affiliationOf(person))) return 2;
    return person.photo ? 0 : 1;
  };
  const people = [...team].sort((a, b) => rank(a) - rank(b));
  return (
    <section id="team" className={ui.team} aria-labelledby="team-title">
      <div className={ui.wrap}>
        <div className={ui.heading}>
          <h2 id="team-title">
            The studio <span>and its network</span>
          </h2>
          <Link href="/team" className={ui.textLink}>
            Meet everyone <Arrow />
          </Link>
        </div>
        <Directory>
          {people.map((person) => (
            <li key={person.id}>
              <Link prefetch={false} href={`/team/${person.id}`} className={ui.profile}>
                <Portrait
                  person={person}
                  sizes="(max-width: 560px) 68vw, (max-width: 820px) 35vw, (max-width: 1060px) 29vw, (max-width: 1360px) 21vw, 278px"
                  className={ui.face}
                />
                <h3>
                  {person.name}
                  <Arrow />
                </h3>
                <p>{person.role}</p>
                <small>{affiliationOf(person)}</small>
              </Link>
            </li>
          ))}
        </Directory>
      </div>
    </section>
  );
}

export function Process({ open = true }: { open?: boolean }) {
  return (
    <section id="process" className={ui.process} aria-labelledby="process-title">
      <div className={ui.wrap}>
        <div className={ui.heading}>
          <h2 id="process-title">How we hire</h2>
          {open && (
            <a className={ui.textLink} href="#apply">
              Start my application <Arrow />
            </a>
          )}
        </div>
        <Stepper steps={steps} />
        <p className={s.note}>
          For accommodations or a different assessment format, email{" "}
          <a href="mailto:hr@bpulse.dev">hr@bpulse.dev</a> before starting the timed brief.
        </p>
      </div>
    </section>
  );
}

export function ApplySection({ roles }: { roles: Role[] }) {
  return (
    <section id="apply" className={s.apply} aria-labelledby="apply-title">
      <div className={`${ui.wrap} ${ui.applyGrid}`}>
        <div className={ui.applyCopy}>
          <h2 id="apply-title">
            Start your <span>application.</span>
          </h2>
          <p>{submitNote}</p>
          <ul className={s.commit}>
            {commitments.map((line) => (
              <li key={line}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="8" cy="8" r="7.25" />
                  <path d="M5 8.3l2 2 4-4.3" />
                </svg>
                {line}
              </li>
            ))}
          </ul>
          <p className={s.workLink}>
            <Link prefetch={false} href="/careers/application">
              Check my application <Arrow />
            </Link>
          </p>
        </div>
        <div className={ui.applyForm}>
          <ApplyForm roles={roles} />
        </div>
      </div>
    </section>
  );
}
