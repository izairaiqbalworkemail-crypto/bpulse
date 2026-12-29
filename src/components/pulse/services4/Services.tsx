"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Facts, LineView, NeedView, Price, RungView, Strips, TechView } from "./data";
import { BrandMark } from "@/components/BrandMark";
import { Glyph } from "./glyphs";
import s from "./s4.module.css";

const VISIBLE = 4;
const v = (value: number, max: number) => ({ "--v": Math.max(value / max, value ? 0.06 : 0).toFixed(3) }) as CSSProperties;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Arrow({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Book({ href, external, children = "Book a call" }: { href: string; external: boolean; children?: ReactNode }) {
  const inner = (
    <>
      {children}
      <i aria-hidden="true">
        <Arrow />
      </i>
    </>
  );
  return external ? (
    <a className={s.book} href={href} rel="noopener">
      {inner}
    </a>
  ) : (
    <Link className={s.book} href={href}>
      {inner}
    </Link>
  );
}

function PriceTag({ price }: { price: Price }) {
  return (
    <p className={s.price}>
      <span className={s.priceNow}>{price.now}</span>
      {price.was ? (
        <s className={s.priceWas}>
          <span className={s.sr}>Published price </span>
          {price.was}
        </s>
      ) : null}
    </p>
  );
}

/** Arrow keys move between tabs, as the tabs pattern expects. */
function onTabKeys<T extends string>(ids: T[], current: T, choose: (id: T) => void, prefix: string) {
  return (event: KeyboardEvent) => {
    const index = ids.indexOf(current);
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? ids[(index + 1) % ids.length]
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? ids[(index - 1 + ids.length) % ids.length]
          : event.key === "Home"
            ? ids[0]
            : event.key === "End"
              ? ids[ids.length - 1]
              : null;
    if (!next) return;
    event.preventDefault();
    choose(next);
    document.getElementById(`${prefix}${next}`)?.focus();
  };
}

function TechRow({ tech, max, compact }: { tech: TechView; max: { projects: number; people: number }; compact?: boolean }) {
  return (
    <Link href={tech.href} className={s.tech} data-compact={compact || undefined}>
      <span className={s.techName}>
        <BrandMark name={tech.name} size={28} />
        {tech.name}
      </span>
      <span className={s.techGroup}>{tech.group}</span>
      <span className={s.meters}>
        <span className={s.meter}>
          <span className={s.track}>
            <i className={s.fill} style={v(tech.projects, max.projects)} />
          </span>
          {compact ? <b>{tech.projects}<span className={s.sr}> projects</span></b> : plural(tech.projects, "project")}
        </span>
        <span className={s.meter}>
          <span className={s.track}>
            <i className={`${s.fill} ${s.fill2}`} style={v(tech.people, max.people)} />
          </span>
          {compact ? <b>{tech.people}<span className={s.sr}> specialists</span></b> : plural(tech.people, "specialist")}
        </span>
      </span>
    </Link>
  );
}

function More({ open, total, noun, onClick }: { open: boolean; total: number; noun: string; onClick: () => void }) {
  return (
    <button type="button" className={s.more} aria-expanded={open} onClick={onClick}>
      <span className={s.plus} aria-hidden="true" />
      {open ? "Show fewer" : `Show all ${total} ${noun}`}
    </button>
  );
}

export function Services({
  h1,
  trail,
  lines,
  needs,
  path,
  strips,
  facts,
  faq,
  faces,
  covers,
  bookExternal,
}: {
  h1: string;
  trail: ReactNode;
  lines: LineView[];
  needs: NeedView[];
  path: RungView[];
  strips: Strips;
  facts: Facts;
  faq: { question: string; answer: string }[];
  faces: Record<string, ReactNode>;
  covers: Record<string, ReactNode>;
  bookExternal: boolean;
}) {
  const [active, setActive] = useState(lines[0].id);
  const [need, setNeed] = useState(needs[0].id);
  const [rung, setRung] = useState(path[0].id);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [sticky, setSticky] = useState(false);
  const heroAction = useRef<HTMLDivElement>(null);
  const closeBand = useRef<HTMLDivElement>(null);

  const line = lines.find((item) => item.id === active) ?? lines[0];
  const lineIds = lines.map((item) => item.id);
  const max = { projects: strips.maxProjects, people: strips.maxPeople };
  const toggle = (key: string) => setOpen((state) => ({ ...state, [key]: !state[key] }));
  const more = (key: string, index: number) => (index < VISIBLE || open[key] ? "on" : "off");

  const toExplorer = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("explorer")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  const choose = (id: string, scroll = false) => {
    setActive(id);
    document.getElementById(`tab-${id}`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    if (scroll) window.setTimeout(toExplorer, 40);
  };

  /* A link to /services#web-applications opens that line. */
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (!lines.some((item) => item.id === id)) return;
      setActive(id);
      window.setTimeout(toExplorer, 60);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [lines]);

  /* The phone call bar steps aside while another Book a call is on screen. */
  useEffect(() => {
    const seen = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
      }
      setSticky(seen.size === 0);
    });
    for (const node of [heroAction.current, closeBand.current]) if (node) observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={s.page}>
      {/* 1. First screen */}
      <section className={s.hero} aria-labelledby="services-title">
        <div className={s.shell}>
          {trail}
          <h1 id="services-title" className={s.h1}>
            {h1}
          </h1>
          <div className={s.intro}>
            <p className={s.sentence}>Pick what you need built. See the stack, the people and the price to start.</p>
            <div className={s.actions} ref={heroAction}>
              <Book href={line.book} external={bookExternal} />
              <Link href="/pricing" className={s.quiet}>
                See every price
              </Link>
            </div>
          </div>
          <div
            className={s.tiles}
            role="tablist"
            aria-label="Service lines"
            onKeyDown={onTabKeys(lineIds, active, (id) => choose(id), "tab-")}
          >
            {lines.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={item.id === active}
                aria-controls={item.id}
                tabIndex={item.id === active ? 0 : -1}
                className={`${s.tone} ${s.tile}`}
                data-tone={item.tone}
                style={{ "--i": index } as CSSProperties}
                onClick={() => choose(item.id)}
              >
                <Glyph id={item.id} />
                <span className={s.tileMark} aria-hidden="true">
                  <Arrow size={16} />
                </span>
                <span className={s.tileName}>{item.short}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. The explorer: every line is in the page, one is open */}
      <section id="explorer" className={s.explorer} aria-label="Service explorer">
        <div className={s.shell}>
          {lines.map((item) => {
            const isOpen = item.id === active;
            return (
              <article
                key={item.id}
                id={item.id}
                role="tabpanel"
                aria-labelledby={`tab-${item.id}`}
                tabIndex={isOpen ? 0 : -1}
                data-panel=""
                data-open={isOpen}
                data-tone={item.tone}
                className={`${s.tone} ${s.panel}`}
              >
                <div className={s.card}>
                  <div className={s.main}>
                    <header className={s.pHead}>
                      <span className={s.badge} data-tone={item.tone}>
                        <Glyph id={item.id} />
                      </span>
                      <h2 className={s.pName}>{item.name}</h2>
                      <p className={s.summary}>{item.summary}</p>
                      {item.id === "rescue-audit" && (
                        <Link className={s.quiet} href="/vibe-code-cleanup">
                          Explore Vibe Code Cleanup{"\u00a0"}<Arrow size={16} />
                        </Link>
                      )}
                      <details className={s.scope}>
                        <summary>
                          <span className={s.plus} aria-hidden="true" />
                          What is in scope
                        </summary>
                        <div className={s.scopeBody}>
                          <ul>
                            {item.includes.map((text) => (
                              <li key={text}>{text}</li>
                            ))}
                          </ul>
                          <p className={s.boundary}>
                            <b>Not in scope</b>
                            {item.notIncluded}
                          </p>
                        </div>
                      </details>
                    </header>

                    <div className={s.modules}>
                      <section className={s.module} style={{ "--m": 0 } as CSSProperties}>
                        <h3 className={s.mTitle}>It covers</h3>
                        <div className={s.chips}>
                          {item.covers.map((cover) => (
                            <Link key={cover.id} href={cover.href} className={s.chip} data-tone={item.tone}>
                              {cover.name}
                              <Arrow size={16} />
                            </Link>
                          ))}
                        </div>
                      </section>

                      <section className={s.module} style={{ "--m": 1 } as CSSProperties}>
                        <h3 className={s.mTitle}>The stack behind it</h3>
                        <ul className={s.techs}>
                          {item.stack.map((tech, index) => (
                            <li key={tech.id} className={s.techItem} data-more={more(`${item.id}:stack`, index)}>
                              <TechRow tech={tech} max={max} />
                            </li>
                          ))}
                        </ul>
                        {item.stack.length > VISIBLE ? (
                          <More
                            open={Boolean(open[`${item.id}:stack`])}
                            total={item.stack.length}
                            noun="technologies"
                            onClick={() => toggle(`${item.id}:stack`)}
                          />
                        ) : null}
                      </section>

                      <section className={s.module} style={{ "--m": 2 } as CSSProperties}>
                        <h3 className={s.mTitle}>The pattern, in studies</h3>
                        <div className={s.proof}>
                          {item.proof.map((project) => (
                            <Link key={project.id} href={project.href} className={s.cover}>
                              <span className={s.coverArt}>{covers[project.id]}</span>
                              <span className={s.coverLabel}>{project.label}</span>
                              <span className={s.coverName}>
                                {project.name}
                                <span className={s.sr}>, {project.label}</span>
                              </span>
                            </Link>
                          ))}
                        </div>
                        {item.proof.some((project) => project.study) ? (
                          <p className={s.note}>Engineering studies, not client deliveries.</p>
                        ) : null}
                      </section>

                      <section className={s.module} style={{ "--m": 3 } as CSSProperties}>
                        <h3 className={s.mTitle}>Relevant specialists</h3>
                        <ul className={s.people}>
                          {item.people.map((person, index) => (
                            <li key={person.id} className={s.person} data-more={more(`${item.id}:people`, index)}>
                              <Link href={person.href} className={s.personLink}>
                                <span className={`${s.tone} ${s.face}`} data-tone={item.tone}>
                                  {faces[person.id]}
                                </span>
                                <span>
                                  <span className={s.personName}>{person.name}</span>
                                  <span className={s.personRole}>{person.role}</span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                        {item.people.length > VISIBLE ? (
                          <More
                            open={Boolean(open[`${item.id}:people`])}
                            total={item.people.length}
                            noun="specialists"
                            onClick={() => toggle(`${item.id}:people`)}
                          />
                        ) : null}
                      </section>
                    </div>
                  </div>

                  <aside className={`${s.tone} ${s.ticket}`} data-tone={item.tone} aria-label={`How ${item.name} starts`}>
                    <div className={s.tGroup}>
                      <p className={s.ticketLabel}>How it starts</p>
                      <h3 className={s.ticketName}>{item.start.plain}</h3>
                    </div>
                    <div className={s.tGroup}>
                      <PriceTag price={item.start.price} />
                      {item.start.price.was && facts.offer ? (
                        <p className={s.offer}>
                          {facts.offer.percent}% launch offer, to {facts.offer.ends}
                        </p>
                      ) : null}
                    </div>
                    <p className={s.facts}>
                      <b>{item.start.meter}</b>
                      {item.typical}
                    </p>
                    <div className={s.tEnd}>
                      <Book href={item.book} external={bookExternal} />
                      <Link href={item.start.href} className={s.quiet}>
                        How {item.start.name} works
                      </Link>
                    </div>
                  </aside>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. By need */}
      <section className={`${s.sec} ${s.needs}`} aria-labelledby="needs-title">
        <div className={`${s.shell} ${s.needGrid}`}>
          <div className={s.needAsk}>
            <h2 id="needs-title" className={s.h2}>
              I need to…
            </h2>
            <div
              className={s.needTabs}
              role="tablist"
              aria-labelledby="needs-title"
              onKeyDown={onTabKeys(needs.map((item) => item.id), need, setNeed, "need-")}
            >
              {needs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`need-${item.id}`}
                  aria-selected={item.id === need}
                  aria-controls={`answer-${item.id}`}
                  tabIndex={item.id === need ? 0 : -1}
                  className={s.needTab}
                  onClick={() => setNeed(item.id)}
                >
                  {item.need}
                </button>
              ))}
            </div>
          </div>
          {needs.map((item) => (
            <div
              key={item.id}
              id={`answer-${item.id}`}
              role="tabpanel"
              aria-labelledby={`need-${item.id}`}
              data-answer=""
              data-open={item.id === need}
              className={s.answer}
            >
              <div className={s.matches}>
                {item.lines.map((id) => {
                  const match = lines.find((entry) => entry.id === id)!;
                  return (
                    <a
                      key={id}
                      href={`#${id}`}
                      className={`${s.tone} ${s.match}`}
                      data-tone={match.tone}
                      onClick={(event) => {
                        event.preventDefault();
                        choose(id, true);
                      }}
                    >
                      <Glyph id={id} />
                      <span>{match.short}</span>
                      <Arrow />
                    </a>
                  );
                })}
              </div>
              <div className={s.startLine}>
                <div>
                  <p className={s.startText}>
                    Starts with
                    <Link href={item.start.href} className={s.quiet}>
                      {item.start.plain}
                    </Link>
                  </p>
                  <PriceTag price={item.start.price} />
                </div>
                <Book href={item.book} external={bookExternal} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Industries and technologies */}
      <section className={`${s.sec} ${s.strips}`} aria-labelledby="strips-title">
        <div className={s.shell}>
          <h2 id="strips-title" className={s.h2}>
            By industry, by stack
          </h2>
          <div className={s.stripGrid}>
            <div>
              <div className={s.stripHead}>
                <h3 className={s.stripTitle}>Studies and projects, by industry</h3>
              </div>
              <ul className={s.inds}>
                {strips.industries.map((industry, index) => (
                  <li key={industry.id} className={s.ind} data-more={more("industries", index)}>
                    <Link href={industry.href} className={s.indLink}>
                      <i className={s.indBar} style={v(industry.count, strips.maxIndustry)} aria-hidden="true" />
                      <span className={s.indCount}>{industry.count}</span>
                      <span className={s.indName}>{industry.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {strips.industries.length > VISIBLE ? (
                <More
                  open={Boolean(open.industries)}
                  total={strips.industries.length}
                  noun="industries"
                  onClick={() => toggle("industries")}
                />
              ) : null}
            </div>
            <div>
              <div className={s.stripHead}>
                <h3 className={s.stripTitle}>Technologies in use</h3>
                <p className={s.legend} aria-hidden="true">
                  <i /> projects <i /> specialists
                </p>
              </div>
              <ul className={`${s.tone} ${s.stripTechs}`}>
                {strips.technologies.map((tech, index) => (
                  <li key={tech.id} className={s.techItem} data-more={more("technologies", index)}>
                    <TechRow tech={tech} max={max} compact />
                  </li>
                ))}
              </ul>
              {strips.technologies.length > VISIBLE ? (
                <More
                  open={Boolean(open.technologies)}
                  total={strips.technologies.length}
                  noun="technologies"
                  onClick={() => toggle("technologies")}
                />
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* 5. How an engagement starts */}
      <section className={`${s.sec} ${s.path}`} aria-labelledby="path-title">
        <div className={s.shell}>
          <h2 id="path-title" className={s.h2}>
            How an engagement starts
          </h2>
          <div className={s.pathGrid}>
            <div>
              <div
                className={s.stops}
                role="tablist"
                aria-labelledby="path-title"
                aria-orientation="vertical"
                onKeyDown={onTabKeys(path.map((item) => item.id), rung, setRung, "stop-")}
              >
                {path.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`stop-${item.id}`}
                    aria-selected={item.id === rung}
                    aria-controls={`rung-${item.id}`}
                    tabIndex={item.id === rung ? 0 : -1}
                    data-done={index < path.findIndex((entry) => entry.id === rung)}
                    className={s.stop}
                    onClick={() => setRung(item.id)}
                  >
                    <span className={s.stopName}>{item.plain}</span>
                    <span className={s.stopPrice}>{item.price.now}</span>
                  </button>
                ))}
              </div>
            </div>
            {path.map((item) => (
              <div
                key={item.id}
                id={`rung-${item.id}`}
                role="tabpanel"
                aria-labelledby={`stop-${item.id}`}
                data-rung=""
                data-open={item.id === rung}
                className={s.rung}
              >
                <div className={s.rungSide}>
                  <span className={s.pill}>{item.meter}</span>
                  <h3 className={s.rungName}>{item.name}</h3>
                  <PriceTag price={item.price} />
                </div>
                <div className={s.rungSide}>
                  <p className={s.rungBody}>{item.body}</p>
                  <Link href={item.href} className={s.quiet}>
                    See {item.name}
                  </Link>
                </div>
              </div>
            ))}
              <p className={s.full}>
                A full build is a fixed scope, <b>{facts.fullProject.now}</b>
                {facts.fullProject.was ? (
                  <>
                    {" "}
                    <s>{facts.fullProject.was}</s>
                  </>
                ) : null}
                .
              </p>
          </div>
        </div>
      </section>

      {/* 6. Questions and the close */}
      <section className={s.sec} aria-labelledby="questions-title">
        <div className={`${s.shell} ${s.endGrid}`}>
          <div>
            <h2 id="questions-title" className={s.h2}>
              Questions
            </h2>
            <div className={s.qs}>
              {faq.slice(0, VISIBLE).map((item) => (
                <details key={item.question} className={s.q}>
                  <summary>
                    {item.question}
                    <span className={s.plus} aria-hidden="true" />
                  </summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
          <div className={s.close} ref={closeBand}>
            <div className={s.closeGlyphs} aria-hidden="true">
              {lines.slice(0, 4).map((item) => (
                <span key={item.id} className={s.tone} data-tone={item.tone}>
                  <Glyph id={item.id} />
                </span>
              ))}
            </div>
            <h2 className={s.closeTitle}>Tell us what you need built.</h2>
            <p className={s.closeText}>Book a call. We will say which service fits and what it starts at.</p>
            <div className={s.actions}>
              <Book href={line.book} external={bookExternal} />
              <Link href="/read" className={s.quiet}>
                Or get a free written review
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className={s.foot} aria-hidden="true" />
      {bookExternal ? (
        <a className={s.sticky} data-sticky="" data-show={sticky} href={line.book} rel="noopener">
          Book a call <Arrow />
        </a>
      ) : (
        <Link className={s.sticky} data-sticky="" data-show={sticky} href={line.book}>
          Book a call <Arrow />
        </Link>
      )}
    </div>
  );
}
