import type { ReactNode } from "react";
import Link from "next/link";
import { Portrait } from "@/components/pulse/Portrait";
import { ladder, noDiscount, type LadderRung } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerText } from "@/content/launch-offer";
import type { Specialist } from "@/content/types";

/**
 * The shared pieces of the pricing, process and offer pages.
 * Every price shown through these comes from the published ladder.
 */

/**
 * A published price set as type. The string is the ladder's own; this only
 * decides which parts are numerals and which are the small words between.
 */
export function Price({ value, className }: Readonly<{ value: string; className?: string }>) {
  const cls = className ? `bpe-price ${className}` : "bpe-price";
  const reduced = offerText(value);
  const shown = reduced ?? value;
  const per = shown.match(/\s+(per month|a month)$/);
  const core = per ? shown.slice(0, per.index) : shown;
  const parts = core.split(/\s+to\s+/);

  return (
    <span className={cls}>
      {reduced ? (
        <s className="bpe-price-was">
          <span className="bp-sr">Published price </span>
          {value}
        </s>
      ) : null}
      {reduced ? <span className="bp-sr">Launch offer price </span> : null}
      {parts.map((part, index) => (
        <span key={part} className="bpe-price-n">
          {index > 0 ? <span className="bpe-price-sm">to </span> : null}
          {part}
        </span>
      ))}
      {per ? <span className="bpe-price-sm">{per[1]}</span> : null}
    </span>
  );
}

/** One calm line saying the launch offer is running, and until when. */
export function OfferLine({ className }: Readonly<{ className?: string }>) {
  const offer = activeOffer();
  if (!offer) return null;
  return (
    <p className={className ? `bpe-offerline ${className}` : "bpe-offerline"}>
      <b>{offer.percent}% off for launch.</b> Every paid engagement agreed before{" "}
      {offerEndLabel(offer)}. The same for every client.
    </p>
  );
}

/** Compatibility: kept until every page has moved to the new layout. */
export function Rule({ className }: Readonly<{ className?: string }>) {
  return <span className={className ? `bpe-rule ${className}` : "bpe-rule"} aria-hidden="true" />;
}

/** Compatibility: the old opening, drawn with the new top. */
export function OfferOpening({
  price,
  meter,
  title,
  lede,
  credit,
  children,
}: Readonly<{
  label?: ReactNode;
  price: string;
  meterLabel?: string;
  meter: string;
  title: ReactNode;
  lede: ReactNode;
  credit?: ReactNode;
  children?: ReactNode;
}>) {
  return (
    <OfferTop name="Offer" title={title} lede={lede} price={price} meter={meter} credit={credit}>
      {children}
    </OfferTop>
  );
}

export function Arrow() {
  return (
    <span className="bp-btn-arrow" aria-hidden="true">
      →
    </span>
  );
}

/**
 * The top of a single-offer page. The sentence and the action on one side,
 * and on the other a card that answers the three questions a buyer has
 * first: how much, how long, and what happens to the money.
 */
export function OfferTop({
  name,
  title,
  lede,
  price,
  meter,
  credit,
  facts,
  tone = "blue",
  children,
}: Readonly<{
  name: string;
  tone?: "blue" | "ink" | "mint" | "coral" | "mist";
  title: ReactNode;
  lede: ReactNode;
  price: string;
  meter: string;
  credit?: ReactNode;
  facts?: readonly string[];
  children?: ReactNode;
}>) {
  return (
    <section className="bpe-top" aria-labelledby="offer-heading">
      <div className="bp-shell bpe-top-grid">
        <div className="bpe-top-say">
          <p className="bpe-crumb">
            <Link href="/pricing">Pricing</Link>
            <span aria-hidden="true">/</span>
            <span>{name}</span>
          </p>
          <h1 id="offer-heading" className="bp-page-title bpe-top-title">
            {title}
          </h1>
          <p className="bp-lede">{lede}</p>
          {children ? <div className="bpe-actions">{children}</div> : null}
        </div>

        <aside className={`bpe-ticket bpe-ticket-${tone}`} aria-label={`${name}: price and duration`}>
          <dl className="bpe-ticket-main">
            <div>
              <dt>{activeOffer() ? "Launch offer price" : "Published price"}</dt>
              <dd className="bpe-ticket-price">
                <Price value={price} />
              </dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd className="bpe-ticket-meter">{meter}</dd>
            </div>
          </dl>
          <OfferLine />
          {credit ? <p className="bpe-ticket-credit">{credit}</p> : null}
          {facts && facts.length > 0 ? (
            <ul className="bp-chips bpe-ticket-facts">
              {facts.map((fact) => (
                <li key={fact} className="bp-chip">
                  {fact}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="bpe-ticket-rule">The same price for everyone. Any offer is published and applies to all.</p>
        </aside>
      </div>
    </section>
  );
}

export function Head({
  label,
  title,
  lede,
  id,
}: Readonly<{ label?: string; title: ReactNode; lede?: ReactNode; id?: string }>) {
  return (
    <header className="bpe-head">
      {label ? <p className="bp-label">{label}</p> : null}
      <h2 id={id} className="bpe-h2">
        {title}
      </h2>
      {lede ? <p className="bp-lede">{lede}</p> : null}
    </header>
  );
}

/** What is in, and what is not: two cards side by side. */
export function InOut({
  inLabel,
  inLines,
  outLabel,
  outLines,
  note,
  foot,
}: Readonly<{
  inLabel: string;
  inLines: readonly string[];
  outLabel: string;
  outLines: readonly (string | { title: string; body: string })[];
  note?: string;
  foot?: ReactNode;
  small?: boolean;
}>) {
  return (
    <div className="bpe-inout">
      <div className="bpe-in">
        <h3 className="bpe-inout-label">{inLabel}</h3>
        <ul>
          {inLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {note ? <p className="bpe-inout-note">{note}</p> : null}
      </div>
      <div className="bpe-out">
        <h3 className="bpe-inout-label">{outLabel}</h3>
        <ul>
          {outLines.map((line) =>
            typeof line === "string" ? (
              <li key={line}>{line}</li>
            ) : (
              <li key={line.title}>
                <b>{line.title}</b>
                {line.body}
              </li>
            ),
          )}
        </ul>
      </div>
      {foot ? <p className="bpe-inout-foot">{foot}</p> : null}
    </div>
  );
}

export function Questions({
  items,
}: Readonly<{ items: readonly { q: string; a: string }[] }>) {
  return (
    <div className="bpe-qa">
      {items.map((item) => (
        <article key={item.q} className="bpe-qa-row">
          <h3 className="bpe-qa-q">{item.q}</h3>
          <p className="bpe-qa-a">{item.a}</p>
        </article>
      ))}
    </div>
  );
}

/** The published offers in one short list, with this page's offer marked. */
export function Sits({
  here,
  only,
  rule = true,
}: Readonly<{ here?: LadderRung["id"]; only?: readonly LadderRung["id"][]; rule?: boolean }>) {
  const rows = only ? ladder.filter((row) => only.includes(row.id)) : ladder;
  return (
    <div className="bpe-sits">
      <ul>
        {rows.map((row) => {
          const inner = (
            <>
              <span className="bpe-sits-name">
                {row.name}
                {row.id === here ? <span className="bp-chip bp-chip-mist">This page</span> : null}
              </span>
              <span className="bpe-sits-note">
                {row.meter}. {row.credit}
              </span>
              <span className="bpe-sits-price">{offerText(row.price) ?? row.price}</span>
            </>
          );
          return (
            <li key={row.id}>
              {row.id === here ? (
                <div className="bpe-sits-row is-here">{inner}</div>
              ) : (
                <Link href={row.href} className="bpe-sits-row">
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {rule ? <p className="bpe-sits-rule">{noDiscount}</p> : null}
    </div>
  );
}

/**
 * A short sequence. The marker is the step's place in the order, or the
 * step's own name for it ("Day 1", "Week 2") when it has one.
 */
export function Run({
  steps,
}: Readonly<{
  steps: readonly { n?: string; title: string; body?: string }[];
  five?: boolean;
}>) {
  return (
    <ol className="bpe-run" data-count={steps.length}>
      {steps.map((step, index) => (
        <li key={step.title}>
          <span className={step.n ? "bpe-run-n is-word" : "bpe-run-n"}>{step.n ?? index + 1}</span>
          <span className="bpe-run-t">{step.title}</span>
          {step.body ? <span className="bpe-run-b">{step.body}</span> : null}
        </li>
      ))}
    </ol>
  );
}

/** The named engineer behind an offer, with a portrait kept at its own size. */
export function Named({
  person,
  label,
  note,
  children,
}: Readonly<{
  person: Specialist;
  label: string;
  note?: ReactNode;
  children?: ReactNode;
}>) {
  return (
    <div className="bpe-named">
      <Link href={`/team/${person.id}`} className="bpe-named-card">
        <Portrait person={person} sizes="200px" className="bpe-named-face" />
        <span className="bpe-named-id">
          <span className="bp-label">{label}</span>
          <span className="bpe-named-name">{person.name}</span>
          <span className="bpe-named-role">{person.role}</span>
          <span className="bp-link bpe-named-more">Open the profile</span>
        </span>
      </Link>
      <div className="bpe-named-main">
        <p className="bpe-named-quote">{person.philosophy}</p>
        {note ? <div className="bpe-named-note">{note}</div> : null}
        {children ? <div className="bpe-named-cols">{children}</div> : null}
      </div>
    </div>
  );
}

/**
 * The closing section of an offer page: a sentence on one side and the form
 * on a white card on the other, with the other published offers underneath.
 */
export function Room({
  id = "start",
  title,
  dek,
  aside,
  foot,
  under = "cloud",
  children,
}: Readonly<{
  id?: string;
  under?: "cloud" | "white" | "mist";
  title: ReactNode;
  dek?: ReactNode;
  aside?: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
}>) {
  return (
    <div className={`bp-under-${under}`}>
      <section id={id} className="bpe-room bp-sheet bp-sheet-ink" aria-labelledby={`${id}-heading`}>
        <div className="bp-shell bpe-room-grid">
          <div className="bpe-room-say">
            <h2 id={`${id}-heading`} className="bpe-room-title">
              {title}
            </h2>
            {dek ? <p className="bpe-room-dek">{dek}</p> : null}
            {aside ? <div className="bpe-room-aside">{aside}</div> : null}
          </div>
          <div id="intake" className="bpe-room-desk bpe-desk">
            {children}
          </div>
          {foot ? <div className="bpe-room-foot">{foot}</div> : null}
        </div>
      </section>
    </div>
  );
}
