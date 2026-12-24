import "@/app/pulse-studio.css";
import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor } from "@/content/seo-copy";
import { Trail } from "@/components/Trail";
import { JobsBoard } from "@/components/careers/JobsBoard";
import { Gates } from "@/components/pulse/studio/Gates";
import { pageFrame } from "@/content/platform";
import { crewCommitments } from "@/content/process";
import { listRolesData } from "@/lib/careers/repo";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";

export const metadata: Metadata = metadataFor("/careers");

// Reads the roles table. Every other DB page already opts out of prerender;
// without this the production build queries Postgres at build time.
export const dynamic = "force-dynamic";

const gets = [
  {
    id: "pay",
    label: "Pay",
    title: "Published pay bands.",
    body: "On the role cards below. No candidate fee.",
  },
  {
    id: "gate-2",
    label: "Gate 2",
    title: "A paid work sample.",
    body: "You keep the money either way.",
  },
  {
    id: "after-gate-4",
    label: "After Gate 4",
    title: "A named project role.",
    body: "The agreed scope identifies the people responsible.",
    href: "/team/hamza",
    ask: "Open an example",
  },
] as const;

export default async function CareersPage() {
  const roles = await listRolesData().catch(()=>null);

  return (
    <div className="bp-page bps">
      <TrackOnMount event="careers.started" props={{ surface: "careers" }} />

      <header className="bp-shell bps-top">
        <Trail items={[{ name: "Careers" }]} />
        <div className="bps-top-main">
          <p className="bp-label">Applying to the standard</p>
          <h1 className="bp-page-title bps-title">
            A written Gate 0. <em>Then the rest of the gates.</em>
          </h1>
          <div className="bps-top-acts">
            <a href={roles?"#intake":"#start"} className="bp-btn bp-btn-pulse">
              {roles?"Start my application":"Check open roles"}
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </a>
          </div>
        </div>
        <p className="bps-top-lede">
          {pageFrame.careers} No multiple-choice pass/fail gate. Gate 2 is paid whether or not
          you join.
        </p>
      </header>

      <section className="bp-shell" aria-label="What you get">
        <ul className="bps-cr-gets">
          {gets.map((item) => (
            <li key={item.id} className="bps-cr-get">
              <p className="bp-chip bp-chip-mist">{item.label}</p>
              <h2 className="bps-cr-get-title">{item.title}</h2>
              <p className="bps-cr-get-body">{item.body}</p>
              {"href" in item ? (
                <Link href={item.href} className="bp-link">
                  {item.ask}
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section id="start" className="bp-shell bps-cr-board" aria-labelledby="plan">
        <h2 id="plan" className="bps-h2">
          Admission plan
        </h2>
        {roles ? <JobsBoard roles={roles} /> : <p role="status" id="intake" className="bp-lede">We couldn’t load open positions. Please check back later or <Link href="/contact" className="bp-link">contact the studio</Link>.</p>}
      </section>

      <section className="bp-shell bps-gates" aria-labelledby="gates">
        <h2 id="gates" className="bps-h2">
          The five gates
        </h2>
        <Gates />
      </section>

      <section className="bp-shell bps-cr-commit" aria-labelledby="commitments">
        <h2 id="commitments" className="bps-h2">
          Three commitments
        </h2>
        <ul>
          {crewCommitments.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="bps-st-note">
          On submit: you get a private status link and your Gate 0 brief within one business
          day.
        </p>
      </section>
    </div>
  );
}
