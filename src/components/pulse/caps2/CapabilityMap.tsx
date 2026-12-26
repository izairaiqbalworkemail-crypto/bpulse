import Link from "next/link";
import { capabilities } from "@/content/capabilities";
import { getProject } from "@/content/projects";
import { Trail } from "@/components/Trail";
import { Explorer } from "../Explorer";
import { ProjectCover } from "../Poster";
import { Arrow, MobileBar, capabilityHref } from "../work2/bits";
import { ScrollFlag } from "../work2/ScrollFlag";
import s from "../work2/w2.module.css";
import c from "./c2.module.css";

const ACTION = "Start a project";

/** Shorter names so the ring stays legible; the full name is on the row below. */
const short: Record<string, string> = {
  devops: "DevOps",
  integrations: "APIs",
  architecture: "Architecture",
  security: "Security",
  mobile: "Mobile",
  cloud: "Cloud",
  web: "Web apps",
  saas: "SaaS",
  agents: "Agents",
  seo: "Technical SEO",
};

export function CapabilityMap() {
  const n = capabilities.length;
  return (
    <div className={`bp-page ${s.page}`}>
      <header className={`bp-shell ${s.catHero}`}>
        <Trail items={[{ name: "Services", href: "/services" }, { name: "Capabilities" }]} path="/missions" />
        <div className={s.heroText}>
          <h1 className={s.catTitle}>
            What do you need <em>built?</em>
          </h1>
          <p className={s.lede} style={{ maxWidth: "32ch" }}>
            Pick a capability to see the approach, the related work and the
            specialists behind it.
          </p>
          <div className={s.actions}>
            <Link href="/start" className={`bp-btn bp-btn-pulse ${s.btn}`}>
              {ACTION} <Arrow />
            </Link>
            <Link href="/services" className={s.quietLink}>
              See what we build
            </Link>
          </div>
        </div>
        <nav className={c.orbit} aria-label="Capabilities at a glance">
          <span className={c.core} aria-hidden="true">
            {n}
          </span>
          {capabilities.map((cap, i) => {
            const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
            const style = {
              "--cx": Math.cos(angle).toFixed(4),
              "--cy": Math.sin(angle).toFixed(4),
              "--i": i,
            } as React.CSSProperties;
            return (
              <Link key={cap.id} href={capabilityHref(cap.id)} className={c.node} style={style}>
                {short[cap.id] ?? cap.need}
              </Link>
            );
          })}
        </nav>
      </header>

      <section className={`bp-shell ${s.band}`} style={{ paddingTop: 0 }}>
        <ul className={c.map}>
          {capabilities.map((cap) => (
            <li key={cap.id}>
              <Link href={capabilityHref(cap.id)} className={c.row}>
                <span className={c.rowName}>{cap.need}</span>
                <span className={c.rowMeta}>{cap.practice.join(" · ")}</span>
                <span className={c.rowArrow} aria-hidden="true">
                  →
                </span>
                <span className={c.peek} aria-hidden="true">
                  <ProjectCover project={getProject(cap.focus)} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${s.mist} ${s.band}`}>
        <div className="bp-shell">
          <h2 className={s.h2}>Trace it to people and projects.</h2>
          <div className={c.graph}>
            <Explorer />
          </div>
        </div>
      </section>

      <section className={`bp-shell ${s.band}`}>
        <div className={s.end}>
          <h2 className={s.endTitle}>What are you building?</h2>
          <Link href="/start" className={`bp-btn bp-btn-pulse ${s.btn}`}>
            {ACTION} <Arrow />
          </Link>
        </div>
      </section>

      <MobileBar label="Capabilities" href="/start" action={ACTION} />
      <ScrollFlag />
    </div>
  );
}
