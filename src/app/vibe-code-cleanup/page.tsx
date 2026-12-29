import Image from "next/image";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { getProject } from "@/content/projects";
import { BreadcrumbJsonLd, ServiceJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { ProjectIllustration } from "@/components/pulse/work/ProjectIllustration";
import { buildSteps, offerNote } from "@/components/pulse/pricing3/data";
import { Audit, Workspace } from "./Examples";
import { LaunchFlow } from "./LaunchFlow";
import { Icon } from "@/components/pulse/cleanup/Icon";
import { Monitor } from "@/components/pulse/cleanup/Monitor";
import { findings, reportText, tools } from "./data";
import s from "./campaign.module.css";

const path = "/vibe-code-cleanup";
const copy = seoCopy[path];
export const metadata = metadataFor(path);

function Hero() {
  return (
    <header className={s.hero}>
      <div className={"bp-shell " + s.heroGrid}>
        <div className={s.pitch}>
          <p className={s.label}>Vibe Code Cleanup</p>
          <h1>
            You built it with AI. <br />
            Let&apos;s make it ready <br />
            <em>
              for the world.
              <svg aria-hidden="true" viewBox="0 0 365 16" preserveAspectRatio="none">
                <path d="M3 13C89 1 239 0 361 9" pathLength="1" />
              </svg>
            </em>
          </h1>
          <p className={s.lede}>{copy.intro}</p>
          <div className={s.actions}>
            <a href="#launch-check" className="bp-btn bp-btn-pulse">
              Start Launch Check <Icon name="arrow" />
            </a>
            <a href="#report" className={s.link}>
              <Icon name="file" size={19} />
              Sample report
            </a>
          </div>
          <p className={s.hint}>Free · Four questions · No repository access</p>
        </div>
        <Monitor />
      </div>
      <div className={"bp-shell " + s.tools}>
        <div>
          <p>For founders building with</p>
          <ul>
            {tools.slice(0, 6).map(({ name, src }) => (
              <li key={name}>
                {src ? (
                  <Image
                    src={"/brands/" + src + ".svg"}
                    width={name === "v0" ? 46 : 27}
                    height={name === "v0" ? 46 : 27}
                    unoptimized
                    alt={name === "v0" ? name : ""}
                  />
                ) : (
                  <svg width="23" height="27" viewBox="0 0 24 26" aria-hidden="true">
                    <path fill="currentColor" d="M15 0 2 15h8L8 26 22 10h-9z" />
                  </svg>
                )}
                {name !== "v0" && name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}

const decisions = [
  [
    "Keep",
    "The invoice editor",
    "It saves a draft, survives a refresh and restores every line. Keep the flow and add that check to the test suite.",
  ],
  [
    "Repair",
    "The export query",
    "The export works but needs an account boundary. Scope the query and test it with two separate accounts.",
  ],
  [
    "Rebuild",
    "Only the part that needs it",
    "If the data model can’t represent separate owners, compare a migration with patching every query. Agree the cost and rollback plan first.",
  ],
];

function Decisions() {
  return (
    <section className={s.band} aria-labelledby="decisions">
      <div className="bp-shell">
        <p className={s.label}>How we decide</p>
        <h2 id="decisions">What’s worth keeping?</h2>
        <div className={s.decisions}>
          {decisions.map(([name, title, detail], i) => (
            <article key={name}>
              <svg viewBox="0 0 230 76" aria-hidden="true">
                <path
                  d="M17 38H213"
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  opacity=".5"
                  fill="none"
                />
                {[0, 1, 2].map((n) => (
                  <g key={n} transform={`translate(${23 + 70 * n} 16)`}>
                    <rect
                      width="44"
                      height="44"
                      rx={i === 2 ? 22 : 9}
                      fill={i === 2 || (i === 1 && n === 1) ? "currentColor" : "white"}
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d={
                        i === 1 && n === 1
                          ? "M13 22h18M22 13v18"
                          : i === 2
                            ? "m14 22 8-8 8 8-8 8z"
                            : "m14 22 6 6 11-12"
                      }
                      fill="none"
                      stroke={i === 2 || (i === 1 && n === 1) ? "white" : "currentColor"}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </svg>
              <h3>{name}</h3>
              <strong>{title}</strong>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Report() {
  return (
    <section className={s.band + " " + s.mist} aria-labelledby="report-heading" id="report">
      <div className={"bp-shell " + s.split}>
        <div>
          <p className={s.label}>Sample report</p>
          <h2 id="report-heading">A fix you can verify.</h2>
          <p className={s.lede}>
            Each finding tells you what happened, why it matters and which test would prove the fix. Take
            the plan to your own team or ask us to work through it.
          </p>
          <a
            className="bp-btn bp-btn-ink"
            download="bpulse-illustrative-findings.txt"
            href={"data:text/plain;charset=utf-8," + encodeURIComponent(reportText)}
          >
            <Icon name="download" size={18} />
            Download sample (.txt)
          </a>
        </div>
        <article className={s.report}>
          <div className={s.reportMeta}>
            <span>ENG / 024</span>
            <b>Illustrative</b>
          </div>
          <h3>Invoice exports</h3>
          <p>Staging · Revision 8fa12c4 · Synthetic accounts</p>
          <p className={s.verdict}>
            <strong>Repair</strong> Hold release until the access check passes.
          </p>
          {findings.map(({ id, title, severity, evidence, action, test }, i) => (
            <details key={id} open={i === 0}>
              <summary>
                <span>
                  {id} · {severity}
                </span>
                <strong>{title}</strong>
                <Icon name="plus" size={18} />
              </summary>
              <div>
                <p>
                  <b>Evidence</b> {evidence}
                </p>
                <p>
                  <b>Fix</b> {action}
                </p>
                <p>
                  <b>Verify</b> {test}
                </p>
              </div>
            </details>
          ))}
          <small>Scope excludes live data, billing and third-party services.</small>
        </article>
      </div>
    </section>
  );
}

const studies = [
  [
    "tenant-isolation",
    "Engineering study",
    "How a Lovable compliance app can separate each organisation’s evidence in the database.",
  ],
  [
    "relay",
    "Studio product",
    "How Relay uses PostgreSQL policies to keep each organisation’s sales workspace private.",
  ],
  [
    "breakthrough-pulse",
    "Studio website",
    "How this site keeps prices, search results and enquiry details consistent across pages.",
  ],
];

function Evidence() {
  return (
    <section className={s.band + " " + s.cloud} aria-labelledby="evidence">
      <div className="bp-shell">
        <p className={s.label}>Engineering evidence</p>
        <div className={s.heading}>
          <h2 id="evidence">See the work up close.</h2>
          <Link className={s.link} href="/lab">
            Run the browser demo in our proof lab <Icon name="arrow" />
          </Link>
        </div>
        <div className={s.studies}>
          {studies.map(([id, kind, description]) => {
            const project = getProject(id);
            return (
              <Link key={id} href={"/work/" + project.lotSlug}>
                <div>
                  <ProjectIllustration project={project} />
                </div>
                <span>{kind}</span>
                <h3>
                  {project.name}
                  <Icon name="open" />
                </h3>
                <p>{description}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Packages() {
  const offer = offerNote();
  return (
    <section className={s.band} id="packages" aria-labelledby="pricing-heading">
      <div className="bp-shell">
        <p className={s.label}>Engagements</p>
        <div className={s.heading}>
          <h2 id="pricing-heading">Choose where to start.</h2>
          <Link className={s.link} href="/pricing">
            Compare all packages <Icon name="arrow" />
          </Link>
        </div>
        {offer && <p className={s.offer}>{offer.line}</p>}
        <div className={s.prices}>
          {buildSteps()
            .filter((step) => ["read", "session", "check", "slice"].includes(step.id))
            .map((step) => (
              <Link key={step.id} href={step.href}>
                <div>
                  <h3>{step.name}</h3>
                  <span>{step.meter}</span>
                </div>
                <p>{step.body}</p>
                <strong>
                  {step.price.was && <s>{step.price.was}</s>}
                  {step.price.now}
                </strong>
                <Icon name="open" />
              </Link>
            ))}
        </div>
      </div>
    </section>
  );
}

export default function CleanupPage() {
  return (
    <div className={`bp-page ${s.page}`}>
      <noscript>
        <style>{`[data-cleanup-js]{display:none!important}`}</style>
      </noscript>
      <WebPageJsonLd name={copy.h1} description={copy.description} path={path} />
      <BreadcrumbJsonLd
        items={[
          { name: "Services", url: canonicalUrl("/services") },
          { name: "Vibe Code Cleanup", url: canonicalUrl(path) },
        ]}
      />
      <ServiceJsonLd
        name="Vibe Code Cleanup"
        path={path}
        price=""
        serviceType="AI app review and remediation"
        description={copy.intro}
      />
      <Hero />
      <Audit />
      <LaunchFlow>
        <Decisions />
        <Report />
        <Workspace />
        <Evidence />
        <Packages />
      </LaunchFlow>
    </div>
  );
}
