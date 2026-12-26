import Link from "next/link";
import { brand } from "@/config/brand";
import { capabilitiesForPerson, offerForCapability } from "@/content/capabilities";
import { creditsFor, technologyHref } from "@/content/knowledge";
import { activeOffer, offerEndLabel, offerText } from "@/content/launch-offer";
import { projectStatusLabel } from "@/content/projects";
import { affiliationOf, introductionFor } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { BrandMark } from "@/components/BrandMark";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import { socialLinks } from "../people/data";
import { guideFor } from "../people/guide";
import { directory, discipline, portfolioFor } from "../people/portfolio";
import { Arrow } from "./ActionBar";
import { GuideChat } from "./GuideChat";
import { Reveal } from "./Reveal";
import { Share } from "./Share";
import { ACTION, startHref, teamHref } from "./routes";
import page from "./people.module.css";
import c from "./chat.module.css";
import s from "./profile.module.css";

const VISIBLE = 4;

export function ProfilePage({ person }: { person: Specialist }) {
  const guide = guideFor(person);
  const first = guide.first;
  const start = startHref("?person=" + person.id);
  const offer = activeOffer();
  const offerNote = offer
    ? `Launch offer: ${offer.percent}% off until ${offerEndLabel(offer)}.`
    : null;
  const services = capabilitiesForPerson(person.id).slice(0, 3);
  const credits = creditsFor(person.id);
  const related = portfolioFor(person).filter((item) => !item.credit);
  const links = socialLinks(person);
  const record = person.record;
  const index = directory.findIndex((item) => item.id === person.id);
  const neighbour = (delta: number) =>
    directory[(index + directory.length + delta) % directory.length];
  const stack = person.stack.map((name) => ({ name, href: technologyHref(name) }));

  return (
    <div className={`bp-page ${page.page} ${s.profile}`} data-person={person.id}>
      {/* ── First screen: who, in two lines, and one action ── */}
      <header className={`bp-shell ${s.hero}`}>
        <div className={s.heroSay}>
          <Link href={teamHref()} className={s.back}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M16 10H4M9 5l-5 5 5 5" />
            </svg>
            All people
          </Link>
          <p className={s.role}>{discipline(person)}</p>
          <h1 className={s.name}>{person.name}</h1>
          <p className={s.bio}>{person.bio}</p>
          <div className={s.heroAct}>
            <Link href={start} className={page.go}>
              {ACTION} <Arrow />
            </Link>
            <Link
              href={`/direct/${person.id}`}
              className={`${page.go} ${page.goLight}`}
            >
              Write {first} directly
            </Link>
            <span>{affiliationOf(person)}</span>
          </div>
        </div>
        <div className={s.heroArt}>
          <span className={s.plate} aria-hidden="true" />
          <span className={s.ring} aria-hidden="true" />
          <div className={s.face}>
            <Portrait person={person} sizes="(max-width: 760px) 92vw, 520px" />
          </div>
        </div>
      </header>

      {/* ── What to bring ── */}
      <section className={s.bring} aria-labelledby="bring">
        <div className={`bp-shell ${s.bringIn}`}>
          <Reveal className={s.bringSay}>
            <h2 id="bring" className={s.kicker}>
              What to bring {first}
            </h2>
            <p className={s.statement}>{person.writeAbout}</p>
          </Reveal>
          {services.length ? (
            <ul className={s.asks}>
              {services.map((service, n) => {
                const rung = offerForCapability(service.id);
                const now = offerText(rung.price);
                return (
                  <Reveal as="li" key={service.id} delay={n * 80}>
                    <Link href={service.href} className={s.ask}>
                      <span className={s.askName}>{service.need}</span>
                      <span className={s.askPrice}>
                        {rung.name} ·{" "}
                        {now ? (
                          <>
                            <s>{rung.price}</s> <b>{now}</b>
                          </>
                        ) : (
                          rung.price
                        )}
                      </span>
                      <Arrow />
                    </Link>
                  </Reveal>
                );
              })}
              {offerNote && services.some((x) => offerText(offerForCapability(x.id).price)) ? (
                <li className={s.offerNote}>{offerNote}</li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </section>

      {/* ── Expertise and stack ── */}
      <section className={`bp-shell ${s.section} ${s.craft}`} aria-labelledby="expertise">
        <Reveal className={s.craftSay}>
          <h2 id="expertise" className={page.h2}>
            Expertise <em>and stack</em>
          </h2>
          <blockquote className={s.quote}>“{person.philosophy}”</blockquote>
        </Reveal>
        <div className={s.craftList}>
          <ul className={s.focus}>
            {person.focus.map((item, n) => (
              <Reveal as="li" key={item} delay={n * 60}>
                {item}
              </Reveal>
            ))}
          </ul>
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
          {person.domains.length ? (
            <p className={s.domains}>{person.domains.join(" · ")}</p>
          ) : null}
        </div>
      </section>

      {/* ── Career, as the record gives it ── */}
      {record.length ? (
        <section className={`bp-shell ${s.section} ${s.career}`} aria-labelledby="career">
          <h2 id="career" className={page.h2}>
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
        </section>
      ) : null}

      {/* ── Work: credits, then studies matched by skill ── */}
      {credits.length || related.length ? (
        <section className={s.work} aria-labelledby="work">
          <div className="bp-shell">
            <h2 id="work" className={page.h2}>
              Work
            </h2>
            {credits.length ? (
              <ul className={s.credits}>
                {credits.map(({ project, line }) => (
                  <Reveal as="li" key={project.id}>
                    <Link href={"/work/" + project.id} className={s.credit}>
                      <span className={s.cover}>
                        <ProjectCover project={project} />
                      </span>
                      <span className={s.creditText}>
                        <span className={s.tag}>
                          Project credit · {projectStatusLabel[project.status]}
                        </span>
                        <span className={s.creditName}>{project.name}</span>
                        <span className={s.creditLine}>{line}</span>
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </ul>
            ) : null}
            {related.length ? (
              <div className={s.related}>
                <div className={s.relatedHead}>
                  <h3>Related studies, matched by skill</h3>
                  <p>
                    A study describes an engineering pattern. These are not
                    credits for {first}.
                  </p>
                </div>
                <ul className={s.studies}>
                  {related.slice(0, 3).map(({ project }, n) => (
                    <Reveal as="li" key={project.id} delay={n * 80}>
                      <Link href={"/work/" + project.id} className={s.study}>
                        <span className={s.cover}>
                          <ProjectCover project={project} />
                        </span>
                        <span className={s.studyName}>{project.name}</span>
                        <span className={s.studyTag}>
                          {projectStatusLabel[project.status]} · {project.industry}
                        </span>
                      </Link>
                    </Reveal>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* ── Public links that exist, and sharing ── */}
      <section className={`bp-shell ${s.section} ${s.links}`} aria-labelledby="links">
        <h2 id="links" className={page.h2}>
          Find {first} <em>elsewhere</em>
        </h2>
        <div className={s.reachList}>
          {links.map((link) => (
            <a
              key={link.label}
              className={`${s.reach} ${s.reachOut}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer me"
            >
              {link.label}
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6 14 14 6M7 6h7v7" />
              </svg>
            </a>
          ))}
          <Share url={`${brand.url}/team/${person.id}`} name={first} />
        </div>
      </section>

      {/* ── One action, and the neighbours ── */}
      <section className={s.close} aria-labelledby="close">
        <div className={`bp-shell ${s.closeIn}`}>
          <Reveal className={s.closeSay}>
            <h2 id="close" className={page.h2}>
              Bring a brief.
            </h2>
            <p>{introductionFor(person)}</p>
            <Link href={start} className={`${page.go} ${page.goLight}`}>
              {ACTION} <Arrow />
            </Link>
          </Reveal>
          <nav className={s.next} aria-label="More profiles">
            {[-1, 1].map((delta) => {
              const other = neighbour(delta);
              return (
                <Link key={delta} href={teamHref(other.id)}>
                  <Portrait person={other} sizes="72px" />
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
          <BrandMark name={name} size={24} />
          {name}
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M6 14 14 6M7 6h7v7" />
          </svg>
        </Link>
      ) : (
        <span>
          <BrandMark name={name} size={24} />
          {name}
        </span>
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
