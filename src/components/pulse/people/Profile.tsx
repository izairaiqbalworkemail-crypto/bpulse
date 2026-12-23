import Link from "next/link";
import {
  capabilitiesForPerson,
  offerForCapability,
} from "@/content/capabilities";
import { projectsForTechnology } from "@/content/projects";
import { brand } from "@/config/brand";
import type { Specialist } from "@/content/types";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import { ShareActions } from "./ShareActions";
import { PortfolioChat } from "./PortfolioChat";
import { Networks } from "./Networks";
import { ProfileReach } from "./ProfileReach";
import { directory, discipline, portfolioFor } from "./portfolio";
import { guideFor } from "./guide";

export function Profile({ person }: { person: Specialist }) {
  const g = guideFor(person);
  const work = portfolioFor(person);
  const index = directory.findIndex((item) => item.id === person.id);
  const neighbour = (delta: number) =>
    directory[(index + directory.length + delta) % directory.length];
  const options = capabilitiesForPerson(g.id);
  return (
    <div className="bp-page pf" data-person={g.id}>
      <div className="bp-shell">
        <nav className="pf-breadcrumb" aria-label="Portfolio navigation">
          <Link href="/team">← All people</Link>
          <div>
            <a href="#expertise">Expertise</a>
            <a href="#credits">Work</a>
            <a href="#ask">Ask a question</a>
          </div>
        </nav>
        <header className="pf-intro">
          <div className="pf-photo">
            <Portrait person={person} sizes="(max-width:760px) 90vw, 420px" />
          </div>
          <div className="pf-bio">
            <p className="pf-role">{discipline(person)}</p>
            <h1 className="bp-page-title">{g.name}</h1>
            <p className="pf-about">{g.bio}</p>
            <ProfileReach id={person.id} />
            <div className="pf-buttons">
              <a className="bp-btn bp-btn-pulse" href="#ask">
                Ask about {g.first} <span aria-hidden>↓</span>
              </a>
              <Link
                className="bp-btn bp-btn-quiet"
                href={"/start?person=" + g.id}
              >
                Start a project <span aria-hidden>↗</span>
              </Link>
            </div>
            <Networks guide={g} />
          </div>
        </header>
        <section id="expertise" className="pf-section pf-expertise">
          <div>
            <p className="bp-label">{g.relationship}</p>
            <h2>Expertise</h2>
            <blockquote>“{g.philosophy}”</blockquote>
          </div>
          <dl>
            {(
              [
                ["Focus", g.focus],
                ["Tools", g.stack],
                ["Domains", g.domains],
              ] as const
            ).map(([title, items]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>
                  {items.map((item) =>
                    title === "Tools" && projectsForTechnology(item).length ? (
                      <Link
                        key={item}
                        href={"/work?technology=" + encodeURIComponent(item)}
                      >
                        {item} ↗
                      </Link>
                    ) : (
                      <span key={item}>{item}</span>
                    )
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section id="credits" className="pf-section">
          <p className="bp-label">Project library</p>
          <h2>
            {work.some((w) => w.credit)
              ? "Project credits & related studies"
              : "Related project studies"}
          </h2>
          <p className="pf-explain">
            Related studies illustrate {g.first}’s specialties. Only work with a
            confirmed contribution carries a personal credit.
          </p>
          <div className="pf-tiles" data-count={work.length}>
            {work.map(({ project: p, credit }) => (
              <Link key={p.id} href={"/work/" + p.id} className="pf-tile">
                <div className="pf-tile-cover">
                  <ProjectCover project={p} />
                </div>
                <p className="bp-label">
                  {credit ? "Project credit" : "Related study"} · {p.industry}
                </p>
                <h3>
                  {p.name} <span aria-hidden>↗</span>
                </h3>
                <p>{credit ?? p.scope}</p>
              </Link>
            ))}
          </div>
        </section>
        <div className="pf-section pf-discuss">
          <div className="pf-services">
            <p className="bp-label">Working together</p>
            <h2>Ask about {g.first}’s work.</h2>
            <p className="pf-explain">{g.intro}</p>
            {options.map((s) => {
              const offer = offerForCapability(s.id);
              return (
                <article key={s.id}>
                  <h3>
                    <Link href={s.href}>{s.need} ↗</Link>
                  </h3>
                  <p>{s.question}</p>
                  <Link
                    href={
                      offer.href + "?person=" + g.id + "&capability=" + s.id
                    }
                  >
                    {offer.name} · {offer.price} →
                  </Link>
                </article>
              );
            })}
            <Link className="bp-link" href={"/direct/" + g.id}>
              Specialist enquiry
            </Link>
          </div>
          <PortfolioChat guide={g} key={g.id} />
        </div>
        <div className="pf-share">
          <ShareActions url={brand.url + "/team/" + g.id} name={g.first} />
        </div>
        <nav className="pf-more" aria-label="More portfolios">
          {[-1, 1].map((delta) => {
            const other = neighbour(delta);
            return (
              <Link href={"/team/" + other.id} key={other.id}>
                <Portrait person={other} sizes="54px" />
                <div>
                  <span>{delta === 1 ? "Next →" : "← Previous"}</span>
                  {other.name}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
