import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Reveal, Switcher } from "@/components/pulse/pricing2/client";
import { Money, cx, toneClass, type Tone } from "@/components/pulse/pricing2/parts";
import p from "@/components/pulse/pricing2/p2.module.css";
import { Portrait } from "@/components/pulse/Portrait";
import type { Specialist } from "@/content/types";
import { Cross, Tick } from "./art";
import s from "./e2.module.css";

/**
 * Server-rendered parts for the engagement pages, How it works, Contact and
 * Products. They sit beside the pricing2 parts (hero, tabs, money, closing)
 * and take every word and every price as props from the content files.
 */

export function Page({ children }: Readonly<{ children: ReactNode }>) {
  return <div className={cx("bp-page", p.page, s.root)}>{children}</div>;
}

export function Go() {
  return <i aria-hidden="true">→</i>;
}

/** A section: one heading, one line, one component. */
export function Block({
  id,
  title,
  line,
  ground = "plain",
  aside,
  children,
}: Readonly<{
  id: string;
  title: ReactNode;
  line?: ReactNode;
  ground?: "plain" | "mist" | "ink";
  /** Sits beside the heading on a wide screen. */
  aside?: ReactNode;
  children: ReactNode;
}>) {
  const heading = (
    <div>
      <h2 id={`${id}-heading`} className={p.h2}>
        {title}
      </h2>
      {line ? <p className={p.sub}>{line}</p> : null}
    </div>
  );
  return (
    <section
      id={id}
      className={
        ground === "plain" ? p.sec : cx(p.band, ground === "mist" ? p.bandMist : p.bandInk)
      }
      style={{ scrollMarginTop: 88 }}
      aria-labelledby={`${id}-heading`}
    >
      <Reveal className="bp-shell">
        <div className={cx(aside ? s.headRow : p.head, p.rise)}>
          {heading}
          {aside}
        </div>
        <div className={p.rise} style={{ "--i": 1 } as CSSProperties}>
          {children}
        </div>
      </Reveal>
    </section>
  );
}

/** A named person, exactly as the public record has them. */
export function PersonChip({
  person,
  ground = "dark",
}: Readonly<{ person: Specialist; ground?: "dark" | "light" }>) {
  return (
    <Link href={`/team/${person.id}`} className={s.person} data-ground={ground}>
      <Portrait person={person} sizes="64px" className={s.personFace} />
      <span>
        <span className={s.personName}>{person.name}</span>
        <span className={s.personRole}>{person.role}</span>
      </span>
    </Link>
  );
}

/**
 * The closing band that holds the page's real form. The form component is
 * passed in untouched; `bpe-desk` is the existing scope that styles it.
 */
export function FormBand({
  title,
  line,
  aside,
  children,
}: Readonly<{ title: ReactNode; line: string; aside?: ReactNode; children: ReactNode }>) {
  return (
    <section
      id="start"
      className={cx(p.band, p.bandInk)}
      style={{ scrollMarginTop: 80 }}
      aria-labelledby="start-heading"
    >
      <span className={s.formOrb} aria-hidden="true" />
      <div className={cx("bp-shell", s.formGrid)}>
        <div className={s.formSay}>
          <h2 id="start-heading" className={s.formTitle}>
            {title}
          </h2>
          <p className={s.formLine}>{line}</p>
          {aside}
        </div>
        <div id="intake" className="bpe-desk" style={{ scrollMarginTop: 96 }}>
          {children}
        </div>
      </div>
    </section>
  );
}

/** Short facts as pills, on the ink band. */
export function Pills({ items }: Readonly<{ items: readonly string[] }>) {
  return (
    <ul className={s.formFacts}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/* ── The Read ─────────────────────────────────────────────────── */

export type ReadSample = {
  kicker: string;
  prepared: string;
  title: string;
  told: { label: string; body: string };
  means: { label: string; body: string; href: string; see: string };
  look: { label: string; items: readonly string[] };
  not: { label: string; body: string };
};

const sentence = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();

/** The published sample read, set as the letter that comes back. */
export function Letter({ doc }: Readonly<{ doc: ReadSample }>) {
  return (
    <div className={s.letterWrap}>
      <span className={s.letterBack} aria-hidden="true" />
      <article className={s.letter} aria-label="Sample read">
        <header className={s.letterHead}>
          <span>
            {sentence(doc.kicker)} · prepared {doc.prepared}
          </span>
        </header>
        <h3>{doc.title}</h3>
        <section>
          <h4>{sentence(doc.told.label)}</h4>
          <p className={s.quote}>{doc.told.body}</p>
        </section>
        <section>
          <h4>{sentence(doc.means.label)}</h4>
          <p>{doc.means.body}</p>
          <p style={{ marginTop: 8 }}>
            <Link href={doc.means.href} className={s.textLink}>
              {doc.means.see}
              <Go />
            </Link>
          </p>
        </section>
        <section>
          <h4>{sentence(doc.look.label)}</h4>
          <ol className={s.looks}>
            {doc.look.items.map((item, index) => (
              <li key={item}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {item}
              </li>
            ))}
          </ol>
        </section>
        <section className={s.limit}>
          <h4>{sentence(doc.not.label)}</h4>
          <p>{doc.not.body}</p>
        </section>
      </article>
    </div>
  );
}

/** Numbered steps on a rail; the last one is the end of the line. */
export function Rail({
  steps,
  pledge,
}: Readonly<{ steps: readonly string[]; pledge?: { lead: string; body: string } }>) {
  return (
    <>
      <ol className={s.rail}>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {pledge ? (
        <p className={s.pledge}>
          <b>{pledge.lead}</b>
          <span>{pledge.body}</span>
        </p>
      ) : null}
    </>
  );
}

export type FitCard = {
  title: string;
  body: string;
  more?: string;
  tone?: "mint" | "mist" | "coral";
  kind?: "yes" | "no";
  href?: string;
  label?: string;
};

/** "A repository read. That is the Check." as a title and its remainder. */
export function asCard(text: string): { title: string; body: string } {
  const cut = text.indexOf(". ");
  return cut < 0 ? { title: text, body: "" } : { title: text.slice(0, cut + 1), body: text.slice(cut + 2) };
}

export function Fit({ cards }: Readonly<{ cards: readonly FitCard[] }>) {
  return (
    <div className={s.fit}>
      {cards.map((card) => (
        <article key={card.title} className={s.fitCard} data-tone={card.tone}>
          <h3>
            <span className={s.token} data-kind={card.kind}>
              {card.kind === "no" ? <Cross /> : <Tick />}
            </span>
            {card.title}
          </h3>
          {card.body ? <p>{card.body}</p> : null}
          {card.more ? <p>{card.more}</p> : null}
          {card.href ? (
            <Link href={card.href} className={s.textLink}>
              {card.label}
              <Go />
            </Link>
          ) : null}
        </article>
      ))}
    </div>
  );
}

/* ── The Session and the First Slice ──────────────────────────── */

/** A drawn figure of the deliverable, with what it holds called out beside it. */
export function Promise({
  figure,
  items,
  stamp = "Illustration",
}: Readonly<{ figure: ReactNode; items: readonly string[]; stamp?: string }>) {
  return (
    <div className={s.promise}>
      <div className={s.figure}>
        <span className={s.stamp}>{stamp}</span>
        {figure}
      </div>
      <ol className={s.callouts}>
        {items.map((item, index) => (
          <li key={item}>
            <span aria-hidden="true">{index + 1}</span>
            {item}
          </li>
        ))}
      </ol>
    </div>
  );
}

export type RouteItem = {
  id: string;
  /** The tab: the visitor's situation, in a few words. */
  label: string;
  title: string;
  body: string;
  tone: Tone;
  /** Another published engagement, with its price straight from the ladder. */
  next?: { label: string; name: string; price: string; meter: string; href: string };
  /** Shown instead of a next step when this page is the answer. */
  here?: { label: string; href: string };
};

/** Which engagement fits: pick a situation, see where it leads. */
export function Routes({
  label,
  items,
  start = 0,
}: Readonly<{ label: string; items: readonly RouteItem[]; start?: number }>) {
  return (
    <Switcher
      label={label}
      variant="verdict"
      start={start}
      tabs={items.map((item) => (
        <span key={item.id}>{item.label}</span>
      ))}
      panels={items.map((item) => (
        <article key={item.id} className={cx(p.outcome, toneClass[item.tone])}>
          <div className={p.outcomeSay}>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </div>
          {item.next ? (
            <div className={p.next}>
              <span className={p.nextLabel}>{item.next.label}</span>
              <span className={p.nextName}>{item.next.name}</span>
              <Money value={item.next.price} />
              <span className={p.chip}>{item.next.meter}</span>
              <Link href={item.next.href} className={p.go}>
                See {item.next.name}
                <Go />
              </Link>
            </div>
          ) : item.here ? (
            <div className={p.next}>
              <span className={s.routeNote} aria-hidden="true">
                <Tick />
              </span>
              <span className={p.nextName}>You are in the right place.</span>
              <a href={item.here.href} className={p.go}>
                {item.here.label}
                <Go />
              </a>
            </div>
          ) : null}
        </article>
      ))}
    />
  );
}

/* ── Second Chair ─────────────────────────────────────────────── */

export type Tier = {
  id: string;
  name: string;
  price: string;
  meter: string;
  body: string;
};

/** How many people a tier seats, read from its own published sentence. */
const counts: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8 };
function seatsOf(tier: Tier) {
  const found = `${tier.meter} ${tier.body}`.toLowerCase().match(/(?:up to )?(one|two|three|four|five|six|eight) (?:person|people)/);
  return found ? counts[found[1]] : 0;
}

const tierTones: readonly Tone[] = ["white", "blue", "ink"];

/** The monthly tiers as three tickets; the page's namesake leads. */
export function Tickets({ tiers, lead }: Readonly<{ tiers: readonly Tier[]; lead: string }>) {
  return (
    <ul className={s.tickets}>
      {tiers.map((tier, index) => {
        const seats = seatsOf(tier);
        return (
          <li
            key={tier.id}
            className={cx(s.tier, toneClass[tierTones[index % tierTones.length]])}
            data-lead={tier.id === lead ? "" : undefined}
          >
            <div className={s.tierTop}>
              <h3 className={s.tierName}>{tier.name}</h3>
              {seats > 0 ? (
                <span className={s.seats} aria-hidden="true">
                  {Array.from({ length: seats }, (_, n) => (
                    <i key={n} />
                  ))}
                </span>
              ) : null}
            </div>
            <span className={s.tierCut} aria-hidden="true" />
            <Money value={tier.price} className={s.tierPrice} />
            <span className={p.chip} style={{ justifySelf: "start" }}>
              {tier.meter}
            </span>
            <p className={s.tierBody}>{tier.body}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** A tier that is not monthly: included with a project, or bought once. */
export function SideTier({
  id,
  tier,
  tone,
  note,
  chips,
}: Readonly<{
  id?: string;
  tier: Tier;
  tone: Tone;
  note?: string;
  chips?: readonly { name: string; body: string }[];
}>) {
  return (
    <article id={id} className={cx(s.sideTier, toneClass[tone])}>
      <div className={s.sideTierHead}>
        <h3>{tier.name}</h3>
        <Money value={tier.price} className={s.tierPrice} />
      </div>
      <p>{note ?? tier.body}</p>
      {chips ? (
        <ul className={s.lookChips} aria-label="What it looks at">
          {chips.map((chip) => (
            <li key={chip.name} title={chip.body}>
              <span>{chip.name}</span>
            </li>
          ))}
        </ul>
      ) : (
        <span className={p.chip} style={{ justifySelf: "start" }}>
          {tier.meter}
        </span>
      )}
    </article>
  );
}

export function Learn({
  skills,
  monthTitle,
  weeks,
}: Readonly<{
  skills: readonly { name: string; body: string }[];
  monthTitle: string;
  weeks: readonly { label: string; detail?: string }[];
}>) {
  return (
    <div className={s.learn}>
      <ul className={s.skills}>
        {skills.map((skill, index) => (
          <li key={skill.name} className={s.skill}>
            <i aria-hidden="true">{index + 1}</i>
            <h3>{skill.name}</h3>
            <p>{skill.body}</p>
          </li>
        ))}
      </ul>
      <div id="month" className={s.month}>
        <h3>{monthTitle}</h3>
        {weeks.map((week) => {
          const [when, what] = week.label.split(" · ");
          return (
            <div key={week.label} className={s.week}>
              <span>{when}</span>
              <div>
                <b>{what ?? week.label}</b>
                {week.detail ? <p>{week.detail}</p> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** One alternative at a time, set against the last column (ours). */
export function Versus({
  columns,
  rows,
}: Readonly<{
  columns: readonly string[];
  rows: readonly { label: string; cells: readonly string[] }[];
}>) {
  const ours = columns.length - 1;
  const others = columns.slice(0, ours);
  return (
    <Switcher
      label="Compare Second Chair with"
      variant="verdict"
      tabs={others.map((column) => (
        <span key={column}>{column}</span>
      ))}
      panels={others.map((column, index) => (
        <div key={column} className={s.versus}>
          <div className={s.versusHead} aria-hidden="true">
            <span />
            <span>{column}</span>
            <span>{columns[ours]}</span>
          </div>
          <dl style={{ display: "grid", gap: 8 }}>
            {rows.map((row) => (
              <div key={row.label} className={s.versusRow}>
                <dt>{row.label}</dt>
                <dd>
                  <span className="bp-sr">{column}: </span>
                  {row.cells[index]}
                </dd>
                <dd>
                  <span className="bp-sr">{columns[ours]}: </span>
                  {row.cells[ours]}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    />
  );
}
