import Link from "next/link";
import { aboutBeliefs, aboutWhat, aboutWhere } from "@/content/about";
import { stats } from "@/content/knowledge";
import { closeStages } from "@/content/process";
import { findProject, projectStatusLabel } from "@/content/projects";
import { productPath, products, releaseLabel } from "@/content/products";
import { ProductMark } from "../products/identity";
import { Portrait, portraitLinkLabel } from "../Portrait";
import { directory } from "../people/portfolio";
import { Arrow, Book, Reveals, StickyBook } from "./bits";
import { Beliefs } from "./Beliefs";
import { Clock } from "./Clock";
import { Rail } from "./Rail";
import { Steps } from "./Steps";
import { teamHref } from "./routes";
import c from "./c4.module.css";
import a from "./about.module.css";

/* Shown when scripts are off: every stage and every belief at once. */
const withoutScripts = `[data-c4-panel][hidden]{display:grid!important}`;

/** Four of the published stages, from first contact to handover. */
const shown = ["read", "scope", "build", "handover"];

/** Where a belief can be checked. A study is named as a study, never as delivery. */
function checkLabel(href: string, mark: string) {
  if (href.startsWith("/work/")) {
    const project = findProject(href.replace("/work/", ""));
    if (project) return `${project.name} · ${projectStatusLabel[project.status]}`;
  }
  return mark.charAt(0).toUpperCase() + mark.slice(1);
}

const firstSentence = (text: string) => {
  const cut = text.indexOf(". ");
  return cut === -1 ? text : text.slice(0, cut + 1);
};

export function AboutPage() {
  const [place, market, offset, reply] = aboutWhere;
  const words = aboutWhat.heading.replace(/\.$/, "").split(" ");
  const city = words.pop();
  const steps = shown.flatMap((id) => {
    const stage = closeStages.find((item) => item.id === id);
    return stage
      ? [{ id, label: stage.label, happens: stage.happens, receive: stage.receive, sign: stage.sign }]
      : [];
  });
  const beliefs = aboutBeliefs.map((belief) => ({
    statement: belief.statement,
    proof: firstSentence(belief.proof),
    href: belief.href,
    check: checkLabel(belief.href, belief.mark),
  }));
  const figures = [
    { n: stats.people, label: "People", href: teamHref(), go: "Meet them" },
    { n: stats.projects, label: "Projects and engineering studies", href: "/work", go: "See the work" },
    { n: stats.capabilities, label: "Services", href: "/missions", go: "See services" },
  ];

  return (
    <div className={`bp-page ${c.page}`}>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>

      {/* 1 · Who the studio is, with everyone in view */}
      <header className={a.hero}>
        <div className={`${c.wrap} ${a.heroIn}`}>
          <div className={a.heroSay}>
            <h1 className={c.h1}>
              {words.join(" ")} <em>{city}.</em>
            </h1>
            <p className={c.lede}>{aboutWhat.dek}</p>
            <Book />
          </div>
          <ul className={a.cast} aria-label="The people in the studio’s network">
            {directory.map((person, n) => (
              <li key={person.id} data-tone={n % 5} data-shape={n % 3} style={{ "--n": n } as React.CSSProperties}>
                <Link
                  href={teamHref(person.id)}
                  aria-label={portraitLinkLabel(person)}
                >
                  <Portrait person={person} sizes="(max-width: 900px) 22vw, 180px" />
                </Link>
              </li>
            ))}
            <li className={a.castAll} style={{ "--n": directory.length } as React.CSSProperties}>
              <Link href={teamHref()}>
                <b>{stats.people}</b>
                <span>
                  people <Arrow />
                </span>
              </Link>
            </li>
          </ul>
        </div>
      </header>

      {/* 2 · The studio in figures */}
      <section className={a.figures} aria-label="The studio in figures">
        <ul className={c.wrap}>
          {figures.map((figure, n) => (
            <li key={figure.label} data-tone={n} data-rv="" style={{ transitionDelay: `${n * 90}ms` }}>
              <Link href={figure.href}>
                <b>{figure.n}</b>
                <span>{figure.label}</span>
                <i>
                  {figure.go} <Arrow />
                </i>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 2b · The products the company builds */}
      <section className={a.products} aria-labelledby="c4-products">
        <div className={c.wrap}>
          <div className={a.peopleHead}>
            <h2 id="c4-products" className={c.h2} data-rv="">
              Products the company <em>builds.</em>
            </h2>
            <Link href="/products" className={c.quiet}>
              See the portfolio <Arrow />
            </Link>
          </div>
          <ul className={a.productList} data-rv="">
            {products.map((product) => (
              <li key={product.slug} data-tone={product.slug}>
                <Link href={productPath(product.slug)}>
                  <ProductMark slug={product.slug} />
                  <b>{product.name}</b>
                  <span>{releaseLabel[product.release]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3 · How the studio works with clients */}
      <section className={c.sec} aria-labelledby="c4-how">
        <div className={c.wrap}>
          <h2 id="c4-how" className={c.h2} data-rv="">
            How a project <em>runs.</em>
          </h2>
          <div data-rv="">
            <Steps steps={steps} moreHref="/how-it-works" />
          </div>
        </div>
      </section>

      {/* 4 · What the studio believes */}
      <section className={a.believe} aria-labelledby="c4-believe">
        <div className={c.wrap}>
          <h2 id="c4-believe" className={a.kicker}>
            What we believe
          </h2>
          <div data-rv="">
            <Beliefs beliefs={beliefs} />
          </div>
        </div>
      </section>

      {/* 5 · Where it is, and how the day overlaps */}
      <section className={`${c.sec} ${c.tint}`} aria-labelledby="c4-where">
        <div className={c.wrap}>
          <h2 id="c4-where" className={c.h2} data-rv="">
            {place.fact.split(",")[0]}, working with <em>the {market.fact}.</em>
          </h2>
          <div data-rv="">
            <Clock offset={offset.fact} note={offset.note} />
          </div>
          <dl className={a.facts} data-rv="">
            {[place, offset, reply].map((row) => (
              <div key={row.fact}>
                <dd>{row.fact}</dd>
                <dt>{row.note}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 6 · The people, and the way in */}
      <section className={c.sec} aria-labelledby="c4-people">
        <div className={c.wrap}>
          <div className={a.peopleHead}>
            <h2 id="c4-people" className={c.h2} data-rv="">
              The people <em>you work with.</em>
            </h2>
            <Link href={teamHref()} className={c.quiet}>
              All {stats.people} profiles <Arrow />
            </Link>
          </div>
          <div data-rv="">
          <Rail label="People in the studio’s network">
            {directory.map((person, n) => (
              <li key={person.id} data-tone={n % 5}>
                <Link href={teamHref(person.id)}>
                  <span className={a.railFace}>
                    <Portrait person={person} sizes="(max-width: 700px) 62vw, 340px" />
                  </span>
                  <b>{person.name}</b>
                  <span>{person.role}</span>
                </Link>
              </li>
            ))}
          </Rail>
          </div>

          <div className={a.close} data-rv="">
            <p>
              Tell us what you&rsquo;re <em>building.</em>
            </p>
            <Book tone="white" />
          </div>
        </div>
      </section>

      <StickyBook />
      <Reveals />
    </div>
  );
}
