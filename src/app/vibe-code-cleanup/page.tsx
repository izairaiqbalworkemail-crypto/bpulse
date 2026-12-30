import { ToolRail } from "@/components/pulse/cleanup/ToolRail";
import Link from "next/link";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { cleanupPackages } from "@/content/cleanup";
import { getProject } from "@/content/projects";
import { BreadcrumbJsonLd, ServiceJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { ProjectIllustration } from "@/components/pulse/work/ProjectIllustration";
import { Portrait } from "@/components/pulse/Portrait";
import { affiliationOf, getSpecialist } from "@/content/specialists";
import { Inspection } from "@/components/pulse/cleanup/Inspection";
import { ServiceLockup } from "@/components/pulse/cleanup/ServiceMark";
import { CleanupLab, ReportDetails, Workspace } from "./Examples";
import { LaunchFlow } from "./LaunchFlow";
import { Icon } from "@/components/pulse/cleanup/Icon";
import { Handover } from "@/components/pulse/cleanup/Handover";
import { findings, reportText } from "./data";
import s from "./campaign.module.css";

const path = "/vibe-code-cleanup";
const copy = seoCopy[path];
export const metadata = metadataFor(path);

function Hero() {
  return (
    <header className={s.hero}>
      <div className={"bp-shell " + s.heroGrid}>
        <div className={s.pitch}>
          <p className={s.label}>
            <ServiceLockup stacked />
          </p>
          <h1>
            Show us the bug.
            <span> An engineer finds the cause.</span>
          </h1>
          <p className={s.lede}>{copy.intro}</p>
          <div className={s.actions}>
            <a href="#enquiry" className="bp-btn">
              Get a free review <Icon name="arrow" />
            </a>
            <a href="#audit" className={s.link}>
              Repair examples <Icon name="arrow" size={18} />
            </a>
          </div>
          <p className={s.hint}>
            <Icon name="lock" size={15} /> No repository access needed for the first review.
          </p>
        </div>
        <Inspection />
      </div>
      <div className={s.rail}>
        <div className="bp-shell">
          <ToolRail />
        </div>
      </div>
    </header>
  );
}

const stages = [
  [
    "Reproduce the bug",
    "We start with the last thing you did before the problem showed up. If it only happens on a phone, with a particular account or after a refund, that’s where we’ll look first.",
  ],
  [
    "Agree on access and cost",
    "The first reply is free. If we need to read the code, we agree on a price and the parts of the repository we can open. We use test data in an isolated environment. Sharing code with an outside AI provider takes separate permission.",
  ],
  [
    "Remove the extra code",
    "A file that looks unused might still run a nightly job. We check those jobs, imports, feature flags and database migrations before deleting anything. We make the changes you approve on a separate branch so you can review every line.",
  ],
  [
    "Test the change and hand it over",
    "We rerun the failing test and check the parts that already worked. Depending on the bug, we also check access rules, browser behavior and performance. You get the code, test results and rollback steps. You decide when to release. Temporary access ends at handover.",
  ],
];

function Process() {
  return (
    <section id="process" className={s.band} aria-labelledby="process-heading">
      <div className={"bp-shell " + s.process}>
        <div>
          <h2 id="process-heading">How a repair actually runs</h2>
          <ol className={s.timeline}>
            {stages.map(([title, body], i) => (
              <li key={title}>
                <details open={i === 0}>
                  <summary>
                    <span>0{i + 1}</span>
                    {title}
                    <Icon name="plus" size={18} />
                  </summary>
                  <p>{body}</p>
                </details>
              </li>
            ))}
          </ol>
          <a className={s.link} href="#launch-check">
            Build a free launch checklist <Icon name="arrow" />
          </a>
        </div>
        <Handover />
      </div>
    </section>
  );
}

function People() {
  return (
    <section aria-labelledby="people-heading">
      <h2 id="people-heading">Our engineers</h2>
      <p className={s.note}>
        We’ll agree on a lead engineer with you before work starts. We bring in independent specialists by
        arrangement.
      </p>
      <div className={s.people} data-studio-object="">
        {["aneeb", "fizza", "hamza"].map((id) => {
          const person = getSpecialist(id);
          return (
            <Link key={id} href={"/team/" + person.id}>
              <Portrait person={person} className={s.person} sizes="(max-width: 660px) 30vw, 170px" />
              <h3>
                {person.name} <Icon name="open" size={16} />
              </h3>
              <p>{person.role}</p>
              <small>{affiliationOf(person)}</small>
            </Link>
          );
        })}
      </div>
      <div className={s.teamLinks}>
        <Link className={s.link} href="/team">
          Meet the whole team <Icon name="arrow" />
        </Link>
        <Link className={s.link} href="/team/zaira">
          SaaS and AI with Zaira <Icon name="open" size={16} />
        </Link>
      </div>
    </section>
  );
}

function Report() {
  return (
    <section className={s.caseFile} id="report" aria-label="Sample report and repair log">
      <div className="bp-shell">
        <ReportDetails>
          <summary>
            <span>
              <i className={s.folder} aria-hidden="true" data-studio-object=""><i/></i> Sample report
            </span>
            <span>The wrong invoice in a CSV download</span>
            <Icon name="plus" size={26} />
          </summary>
          <div className={s.fileSpread}>
            <div>
              <article className={s.report}>
                <div className={s.reportMeta}>
                  <span>Sample report</span>
                  <b>Test accounts</b>
                </div>
                <h3>Invoice exports</h3>

                <p className={s.verdict}>
                  <strong>Hold the release</strong> Account A can download an invoice from account B.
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
              <a
                className={s.link}
                download="bpulse-illustrative-findings.txt"
                href={"data:text/plain;charset=utf-8," + encodeURIComponent(reportText)}
              >
                <Icon name="download" size={18} /> Download sample (.txt)
              </a>
            </div>
            <Workspace />
          </div>
        </ReportDetails>
      </div>
    </section>
  );
}

const studies = [
  ["tenant-isolation", "Engineering study", "Keeping each company’s documents private in a Lovable app."],
  ["relay", "Studio product", "The database rules that keep one sales team out of another’s workspace."],
  [
    "breakthrough-pulse",
    "Studio website",
    "Where the prices on this page come from and how we keep them in sync.",
  ],
];

function Evidence() {
  return (
    <section aria-labelledby="evidence">
      <h2 id="evidence">Selected work</h2>
      <div className={s.studies} data-studio-object="">
        {studies.map(([id, kind, description]) => {
          const project = getProject(id);
          return (
            <Link key={id} href={"/work/" + project.lotSlug}>
              <div>
                <ProjectIllustration project={project} />
              </div>
              <div>
                <span>{kind}</span>
                <h3>
                  {project.name}
                  <Icon name="open" />
                </h3>
                <p>{description}</p>
              </div>
            </Link>
          );
        })}
      </div>
      <Link className={s.link} href="/lab">
        Try the browser demo <Icon name="arrow" />
      </Link>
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
        price={Object.values(cleanupPackages)}
        serviceType="AI app review and remediation"
        description={copy.intro}
      />
      <Hero />
      <CleanupLab />
      <Process />
      <Report />
      <LaunchFlow>
        <div className={"bp-shell " + s.studio}>
          <People />
          <Evidence />
        </div>
      </LaunchFlow>
    </div>
  );
}
