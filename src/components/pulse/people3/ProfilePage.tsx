import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { capabilitiesForPerson, offerForCapability } from "@/content/capabilities";
import { creditsFor, technologyHref } from "@/content/knowledge";
import { activeOffer, offerEndLabel, offerText } from "@/content/launch-offer";
import { projectStatusLabel } from "@/content/projects";
import { affiliationOf, introductionFor } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import { socialLinks } from "../people/data";
import { guideFor } from "../people/guide";
import { directory, discipline, portfolioFor } from "../people/portfolio";
import { Arrow } from "../people2/ActionBar";
import { GuideChat } from "../people2/GuideChat";
import { Reveal } from "../people2/Reveal";
import page from "../people2/people.module.css";
import c from "../people2/chat.module.css";
import { Share } from "./Share";
import { ACTION, startHref, teamHref } from "./routes";
import b from "./base.module.css";
import s from "./profile.module.css";

const VISIBLE = 4;

const Out = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d="M6 14 14 6M7 6h7v7" />
  </svg>
);

/**
 * One person's page. Layout only: every word about the person comes from the
 * record, and a section with nothing on the record is not rendered.
 * `reviews` is a slot for the shared Reviews component, filtered by person.
 */
export function ProfilePage({ person, reviews }: { person: Specialist; reviews?: ReactNode }) {
  const guide = guideFor(person);
  const first = guide.first;
  const start = startHref("?person=" + person.id);
  const offer = activeOffer();
  const offerNote = offer ? `Launch offer: ${offer.percent}% off until ${offerEndLabel(offer)}.` : null;
  const services = capabilitiesForPerson(person.id).slice(0, 3);
  const credits = creditsFor(person.id);
  const related = portfolioFor(person).filter((item) => !item.credit);
  const links = socialLinks(person);
  const record = person.record;
  const index = directory.findIndex((item) => item.id === person.id);
  const neighbour = (delta: number) => directory[(index + directory.length + delta) % directory.length];
  const stack = person.stack.map((name) => ({ name, href: technologyHref(name) }));

  return (
    <div className={`bp-page ${page.page} ${b.root}`} data-person={person.id}>
      {/* ── First screen: who, one sentence, one action, the portrait ── */}
      <header className={`${b.ink} ${s.hero}`}>
        <div className={`bp-shell ${s.heroIn}`}>
          <div className={s.heroSay}>
            <Link href={teamHref()} className={s.back}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M16 10H4M9 5l-5 5 5 5" />
              </svg>
              All people
            </Link>
            <p className={`${b.kicker} ${s.role}`}>{discipline(person)}</p>
            <h1 className={`${b.h1} ${s.name}`}>{person.name}</h1>
            <p className={`${b.lede} ${s.bio}`}>{person.bio}</p>
            <div className={s.act}>
              <Link href={start} className={page.go}>
                {ACTION} <Arrow />
              </Link>
              <Link href={`/direct/${person.id}`} className={b.quiet}>
                Write {first} directly
              </Link>
            </div>
            <ul className={s.reach} aria-label={`${first} elsewhere, and sharing`}>
              <li className={s.tie}>{affiliationOf(person)}</li>
              {links.map((link) => (
                <li key={link.label}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer me" className={s.pill}>
                    {link.label} <Out />
                  </a>
                </li>
              ))}
              <li className={s.shareSet}>
                <Share url={`${brand.url}/team/${person.id}`} name={first} className={s.pill} />
              </li>
            </ul>
          </div>
          <div className={s.art}>
            <span className={s.plate} aria-hidden="true" />
            <div className={s.face}>
              <Portrait person={person} sizes="(max-width: 900px) 92vw, 560px" />
            </div>
          </div>
        </div>
      </header>

      {/* ── What to bring ── */}
      <section className={`${b.sec} ${b.white}`} aria-labelledby="bring">
        <div className="bp-shell">
          <Reveal className={s.bringSay}>
            <h2 id="bring" className={b.kicker}>
              What to bring {first}
            </h2>
            <p className={s.statement}>{person.writeAbout}</p>
          </Reveal>
          {services.length ? (
            <>
              <ul className={s.asks}>
                {services.map((service, n) => {
                  const rung = offerForCapability(service.id);
                  const now = offerText(rung.price);
                  return (
                    <Reveal as="li" key={service.id} delay={n * 80}>
                      <Link href={service.href} className={s.ask}>
                        <span className={s.askRung}>{rung.name}</span>
                        <span className={s.askName}>{service.need}</span>
                        <span className={s.askPrice}>
                          {now ? (
                            <>
                              <b>{now}</b> <s>{rung.price}</s>
                            </>
                          ) : (
                            <b>{rung.price}</b>
                          )}
                          <Arrow />
                        </span>
                      </Link>
                    </Reveal>
                  );
                })}
              </ul>
              {offerNote && services.some((x) => offerText(offerForCapability(x.id).price)) ? (
                <p className={s.offerNote}>
                  <i aria-hidden="true" />
                  {offerNote}
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </section>

      {/* ── Expertise and stack ── */}
      <section className={`${b.sec} ${b.mist}`} aria-labelledby="expertise">
        <div className={`bp-shell ${s.craft}`}>
          <Reveal className={s.craftSay}>
            <h2 id="expertise" className={b.h2}>
              Expertise <em>and stack</em>
            </h2>
            <blockquote className={s.quote}>“{person.philosophy}”</blockquote>
            {person.domains.length ? (
              <ul className={s.domains} aria-label="Domains">
                {person.domains.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </Reveal>
          <div className={s.craftList}>
            <ol className={s.focus}>
              {person.focus.map((item, n) => (
                <Reveal as="li" key={item} delay={n * 60}>
                  <i aria-hidden="true">{String(n + 1).padStart(2, "0")}</i>
                  {item}
                </Reveal>
              ))}
            </ol>
            <div className={s.stack}>
              <ul>
                {stack.slice(0, VISIBLE).map((item) => (
                  <Tech key={item.name} {...item} />
                ))}
              </ul>
              {stack.length > VISIBLE ? (
                <details>
                  <summary>Show all {stack.length} tools</summary>
                  <ul>
                    {stack.slice(VISIBLE).map((item) => (
                      <Tech key={item.name} {...item} />
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* ── Career, only as the record gives it ── */}
      {record.length ? (
        <section className={`${b.sec} ${b.white}`} aria-labelledby="career">
          <div className={`bp-shell ${s.career}`}>
            <h2 id="career" className={b.h2}>
              Career
            </h2>
            <div>
              <ol className={s.record}>
                {record.slice(0, 3).map((row) => (
                  <RecordRow key={row.org + row.line} row={row} />
                ))}
              </ol>
              {record.length > 3 ? (
                <details className={s.more}>
                  <summary>Show all {record.length} entries</summary>
                  <ol className={s.record}>
                    {record.slice(3).map((row) => (
                      <RecordRow key={row.org + row.line} row={row} />
                    ))}
                  </ol>
                </details>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* ── Work: credits first, studies matched by skill kept apart ── */}
      {credits.length || related.length ? (
        <section className={`${b.sec} ${b.ink}`} aria-labelledby="work">
          <div className="bp-shell">
            {credits.length ? (
              <>
                <div className={b.head}>
                  <h2 id="work" className={b.h2}>
                    Credited <em>work</em>
                  </h2>
                  <p className={b.lede}>
                    Credits come from the public project register, in the words written there.
                  </p>
                </div>
                <ul className={s.credits} data-count={Math.min(credits.length, 3)}>
                  {credits.map(({ project, line }, n) => (
                    <Reveal as="li" key={project.id} delay={(n % 3) * 80}>
                      <Link href={"/work/" + project.id} className={s.credit}>
                        <span className={s.cover}>
                          <ProjectCover project={project} />
                        </span>
                        <span className={s.creditText}>
                          <span className={s.tag}>
                            Project credit · {projectStatusLabel[project.status]}
                          </span>
                          <span className={s.creditName}>
                            {project.name} <Arrow />
                          </span>
                          <span className={s.creditLine}>{line}</span>
                        </span>
                      </Link>
                    </Reveal>
                  ))}
                </ul>
              </>
            ) : null}
            {related.length ? (
              <div className={s.related} data-alone={!credits.length || undefined} data-count={Math.min(related.length, 3)}>
                <div className={s.relatedHead}>
                  {credits.length ? (
                    <h3>Related studies, matched by skill</h3>
                  ) : (
                    <h2 id="work">Related studies, matched by skill</h2>
                  )}
                  <p>
                    A study describes an engineering pattern. These are not credits for {first}.
                  </p>
                </div>
                <ul className={s.studies}>
                  {related.slice(0, 3).map(({ project }, n) => (
                    <Reveal as="li" key={project.id} delay={n * 80}>
                      <Link href={"/work/" + project.id} className={s.study}>
                        <span className={s.cover}>
                          <ProjectCover project={project} />
                        </span>
                        <span className={s.studyTag}>
                          {projectStatusLabel[project.status]} · {project.industry}
                        </span>
                        <span className={s.studyName}>{project.name}</span>
                      </Link>
                    </Reveal>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {reviews}

      {/* ── One action, and the neighbours ── */}
      <section className={`${b.close} ${b.blue}`} aria-labelledby="close">
        <div className={`bp-shell ${b.closeIn}`}>
          <Reveal className={b.closeSay}>
            <h2 id="close" className={b.h2}>
              Bring a brief.
            </h2>
            <p className={b.lede}>{introductionFor(person)}</p>
            <Link href={start} className={`${page.go} ${page.goLight}`}>
              {ACTION} <Arrow />
            </Link>
          </Reveal>
          <nav className={s.next} aria-label="More profiles">
            {[-1, 1].map((delta) => {
              const other = neighbour(delta);
              return (
                <Link key={delta} href={teamHref(other.id)} data-dir={delta === 1 ? "next" : "prev"}>
                  <Portrait person={other} sizes="96px" />
                  <span>
                    <small>{delta === 1 ? "Next" : "Previous"}</small>
                    {other.name}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <div className={c.dock}>
        <Link href={start} className={c.dockGo}>
          {ACTION} <Arrow />
        </Link>
        <GuideChat guide={guide} offerNote={offerNote} key={person.id} />
      </div>
    </div>
  );
}

function Tech({ name, href }: { name: string; href?: string }) {
  return (
    <li>
      {href ? (
        <Link href={href}>
          {name} <Out />
        </Link>
      ) : (
        <span>{name}</span>
      )}
    </li>
  );
}

function RecordRow({ row }: { row: Specialist["record"][number] }) {
  return (
    <li>
      <b>
        {row.url ? (
          <a href={row.url} target="_blank" rel="noopener noreferrer">
            {row.org}
          </a>
        ) : (
          row.org
        )}
      </b>
      <span>{row.line}</span>
      {row.metric ? <small>{row.metric}</small> : null}
    </li>
  );
}
