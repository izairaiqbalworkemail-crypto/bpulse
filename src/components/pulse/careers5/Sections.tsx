import { affiliationOf } from "@/content/specialists";
import Link from "next/link";
import type { ReactNode } from "react";
import { Trail } from "@/components/Trail";
import { Reveal } from "../landing5/Reveal";
import { Section, Wrap, shell } from "../landing5/Shell";
import { Portrait } from "../Portrait";
import { ApplyForm, RoleRows } from "./Apply";
import { Path } from "./Path";
import { Stepper } from "./Stepper";
import { TEAM_FIRST, commitments, gateCount, heroFacts, steps, submitNote, team, workFacts, type Role } from "./data";
import s from "./c5.module.css";

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/* ── 1. Hero ─────────────────────────────────────────────────────────────── */
export function Hero({ h1, sentence, open, loaded }: { h1: string; sentence: string; open: boolean; loaded: boolean }) {
  const words = h1.split(" ");
  const cut = Math.ceil(words.length / 2);
  return (
    <header className={s.hero}>
      <Wrap grid className={s.heroGrid}>
        <div className={s.copy}>
          <Trail items={[{ name: "Careers" }]} path="/careers" />
          <p className={s.kicker}>
            <i data-open={open || undefined} aria-hidden="true" />
            {open ? "Applications are open" : loaded ? "No role is open right now" : "Open roles unavailable right now"}
          </p>
          <h1 className={s.title}>
            <span>{words.slice(0, cut).join(" ")}</span> <span>{words.slice(cut).join(" ")}</span>
          </h1>
          <p className={s.sentence}>{sentence}</p>
          <div className={s.actions}>
            {open ? (
              <a href="#apply" className={`${shell.btn} ${shell.primary}`}>
                Start my application
                <Arrow />
              </a>
            ) : (
              <Link href="/contact" className={`${shell.btn} ${shell.primary}`}>
                Contact the studio
                <Arrow />
              </Link>
            )}
            <a href="#process" className={`${shell.btn} ${shell.secondary}`}>
              See the {gateCount} gates
            </a>
          </div>
        </div>
        <div className={s.visual}>
          <Path steps={steps} />
        </div>
        <ul className={s.facts}>
          {heroFacts.map((fact) => (
            <li key={fact.label}>
              <a href={fact.href}>
                <b>{fact.value}</b>
                <span>{fact.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </Wrap>
    </header>
  );
}

/* ── 2. How we work ──────────────────────────────────────────────────────── */
const glyph: Record<string, ReactNode> = {
  scope: (
    <svg viewBox="0 0 200 72" aria-hidden="true">
      <rect className={s.gBox} x="1" y="9" width="62" height="54" rx="6" />
      <path className={s.gDim} d="M12 24h28M12 34h40M12 44h34" />
      <path className={s.gFlow} d="M70 36h34" pathLength="1" />
      <path className={s.gDim} d="M99 31l5 5-5 5" />
      <rect className={s.gBoxOn} x="111" y="9" width="62" height="54" rx="6" />
      <path className={s.gDim} d="M122 24h28M122 34h40" />
      <path className={s.gDraw} d="M122 49c5-8 8 6 13-1s7 5 12-2 6 2 9 1" pathLength="1" />
      <circle className={s.gSeal} cx="186" cy="36" r="9" />
      <path className={s.gTick} d="M182 36.3l3 3 5-5.6" pathLength="1" />
    </svg>
  ),
  build: (
    <svg viewBox="0 0 200 72" aria-hidden="true">
      <rect className={s.gBox} x="1" y="5" width="198" height="18" rx="5" />
      <rect className={s.gBox} x="1" y="27" width="198" height="18" rx="5" />
      <rect className={s.gBox} x="1" y="49" width="198" height="18" rx="5" />
      <circle className={s.gOpen} cx="13" cy="14" r="3.5" />
      <circle className={s.gClosed} cx="13" cy="36" r="3.5" />
      <circle className={s.gLater} cx="13" cy="58" r="3.5" />
      <path className={s.gDim} d="M26 14h62M26 36h78M26 58h50" />
      <path className={s.gDraw} d="M150 14h38M150 36h38M150 58h38" pathLength="1" />
      <circle className={s.gFace} cx="136" cy="14" r="4" />
      <circle className={s.gFace} cx="136" cy="36" r="4" />
      <circle className={s.gFace} cx="136" cy="58" r="4" />
    </svg>
  ),
  handover: (
    <svg viewBox="0 0 200 72" aria-hidden="true">
      <rect className={s.gBox} x="1" y="9" width="110" height="54" rx="6" />
      <path className={s.gDim} d="M30 24h66M30 36h52M30 48h60" />
      <path className={s.gTick} d="M12 24.3l3 3 5-5.6M12 36.3l3 3 5-5.6M12 48.3l3 3 5-5.6" pathLength="1" />
      <path className={s.gFlow} d="M118 36h24" pathLength="1" />
      <circle className={s.gBoxOn} cx="160" cy="36" r="9" />
      <path className={s.gBoxOn} d="M169 36h26M186 36v7M193 36v5" />
      <path className={s.gCut} d="M146 54l44-38" pathLength="1" />
    </svg>
  ),
  review: (
    <svg viewBox="0 0 200 72" aria-hidden="true">
      <path className={s.gDim} d="M4 50h192" />
      <path className={s.gDraw} d="M4 50h192" pathLength="1" />
      {[28, 76, 124, 172].map((x, i) => (
        <g key={x}>
          <rect className={s.gBox} x={x - 16} y={12 + (3 - i) * 4} width="32" height={26 - (3 - i) * 4} rx="4" />
          <circle className={i === 3 ? s.gClosed : s.gOpen} cx={x} cy="50" r="4" />
        </g>
      ))}
    </svg>
  ),
};

export function HowWeWork() {
  return (
    <Section
      id="work"
      tone="cloud"
      index="01"
      eyebrow="How we work"
      title="Four rules you would work under"
    >
      <Reveal>
        <ul className={s.work}>
          {workFacts.map((fact, index) => (
            <li key={fact.id} style={{ ["--i" as string]: index }}>
              <div className={s.glyph}>{glyph[fact.id]}</div>
              <p className={s.when}>{fact.when}</p>
              <h3>{fact.title}</h3>
              <p>{fact.body}</p>
            </li>
          ))}
        </ul>
        <p className={s.workLink}>
          <Link href="/how-it-works">
            Read the whole process
            <Arrow />
          </Link>
          <Link href="/products">Explore our products <Arrow /></Link>
          <Link href="/work">Engineering studies <Arrow /></Link>
          <Link href="/lab">Proof lab <Arrow /></Link>
        </p>
      </Reveal>
    </Section>
  );
}

/* ── 3. Open roles ───────────────────────────────────────────────────────── */
export function Roles({ roles }: { roles: Role[] | null }) {
  const open = roles?.filter((role) => role.status === "open") ?? [];
  const sorted = roles ? [...roles].sort((a, b) => Number(b.status === "open") - Number(a.status === "open")) : [];
  return (
    <Section
      id="roles"
      tone="white"
      index="02"
      eyebrow="Open roles"
      title={
        open.length > 0
          ? open.length === 1
            ? "One role is open"
            : `${open.length} roles are open`
          : roles
            ? "No role is open today"
            : "Roles are unavailable right now"
      }
      lede={
        open.length > 0
          ? "Pay bands are published on every role."
          : undefined
      }
    >
      <Reveal>
        {sorted.length > 0 ? (
          <>
            <RoleRows roles={sorted.slice(0, 4)} />
            {sorted.length > 4 ? (
              <details className={s.more}>
                <summary>Show all {sorted.length} roles</summary>
                <RoleRows roles={sorted.slice(4)} />
              </details>
            ) : null}
          </>
        ) : null}
        {open.length === 0 ? (
          <div className={s.empty} role="status">
            <svg viewBox="0 0 120 72" aria-hidden="true">
              <rect className={s.gBox} x="1" y="5" width="118" height="18" rx="5" />
              <rect className={s.gBox} x="1" y="27" width="118" height="18" rx="5" />
              <rect className={s.gBox} x="1" y="49" width="118" height="18" rx="5" />
              <path className={s.gDim} d="M12 14h40M12 36h56M12 58h32" />
            </svg>
            <div>
              <h3>{roles ? "No open roles right now." : "We couldn’t load open positions."}</h3>
              <p>
                {roles
                  ? "Applications open here when a role does. Until then, write to the studio."
                  : "Please check back later or contact the studio."}
              </p>
            </div>
            <Link href="/contact" className={`${shell.btn} ${shell.secondary}`}>
              Contact the studio
              <Arrow />
            </Link>
          </div>
        ) : null}
        <p className={s.workLink}><Link prefetch={false} href="/careers/application">Check my application <Arrow /></Link></p>
      </Reveal>
    </Section>
  );
}

/* ── 4. The process ──────────────────────────────────────────────────────── */
export function Process({ index = "03" }: { index?: string }) {
  return (
    <Section
      id="process"
      tone="tint"
      index={index}
      eyebrow="The hiring process"
      title={`One application, then ${gateCount} gates`}
    >
      <Reveal>
        <Stepper steps={steps} />
        <p className={s.note}>
          For accommodations or a different assessment format, email <a href="mailto:hr@bpulse.dev">hr@bpulse.dev</a> before starting the timed brief.
        </p>
      </Reveal>
    </Section>
  );
}

/* ── 5. The team ─────────────────────────────────────────────────────────── */
export function Team() {
  const first = team.slice(0, TEAM_FIRST);
  const rest = team.slice(TEAM_FIRST);
  return (
    <Section
      id="team"
      tone="white"
      index="04"
      eyebrow="The team"
      title="The studio and its network"
      lede={`${team.length} public profiles, each with its own page.`}
    >
      <Reveal>
        <ul className={s.team}>
          {first.map((person) => (
            <li key={person.id}>
              <Link href={`/team/${person.id}`} className={s.person}>
                <Portrait person={person} sizes="56px" className={s.face} />
                <span>
                  <b>{person.name}</b>
                  <i>{person.role}</i><i>{affiliationOf(person)}</i>
                </span>
              </Link>
            </li>
          ))}
          {rest.length > 0 ? (
            <li>
              <Link href="/team" className={s.person} data-more>
                <span className={s.stack} aria-hidden="true">
                  {rest.map((person) => (
                    <Portrait key={person.id} person={person} sizes="32px" className={s.mini} />
                  ))}
                </span>
                <span>
                  <b>
                    {rest.length} more
                    <Arrow />
                  </b>
                  <i>See all profiles</i>
                </span>
              </Link>
            </li>
          ) : null}
        </ul>
      </Reveal>
    </Section>
  );
}

/* ── 6. Apply ────────────────────────────────────────────────────────────── */
export function ApplySection({ roles, index = "05" }: { roles: Role[]; index?: string }) {
  return (
    <section id="apply" className={s.apply} aria-labelledby="apply-title">
      <Wrap grid className={s.applyGrid}>
        <div className={s.applyCopy}>
          <p className={shell.eyebrow}>
            <b>{index}</b>
            Apply
          </p>
          <h2 id="apply-title" className={shell.h2}>
            Start your application
          </h2>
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
          <p className={s.note}>{submitNote}</p>
          <p className={s.workLink}><Link prefetch={false} href="/careers/application">Check my application <Arrow /></Link></p>
        </div>
        <div className={s.applyForm}>
          <ApplyForm roles={roles} />
        </div>
      </Wrap>
    </section>
  );
}
