import type { Metadata } from "next";
import { metadataFor } from "@/content/seo-copy";
import { Trail } from "@/components/Trail";
import { ProseSection } from "@/components/ProseSection";
import Link from "next/link";
import s from "./demo.module.css";
import { getDemoOverview } from "@/content/demo";

export const metadata: Metadata = metadataFor("/demo");

export default function DemoOverviewPage() {
  const overview = getDemoOverview();

  return (
    <section className="grid-container py-16 md:py-20">
      <Trail items={[{ name: "Sample engagement" }]} path="/demo" />
      <p className="font-plex-mono text-[13px] uppercase tracking-[0.14em] text-quill/60">
        Sample · {overview.client}
      </p>
      <h2 className="mt-3 font-newsreader text-[clamp(1.75rem,3vw,2.5rem)] leading-title text-ink">
        {overview.engagement}
      </h2>
      <p className="mt-2 font-plex-mono text-data text-quill/70">
        Scope {overview.scopeVersion} locked · {overview.band}
      </p>

      <ol className={s.stages} aria-label="Project stages">
        {overview.stages.map((stage) => {
          const active = "current" in stage && stage.current;
          return (
            <li
              key={stage.id}
              aria-current={active ? "step" : undefined}
              data-done={stage.done}
            >
              <span>
                {stage.done ? "Complete" : active ? "In progress" : "Upcoming"}
              </span>
              {stage.label}
            </li>
          );
        })}
      </ol>
      <div className={s.stats}>
        <Link href="/demo/progress">
          <span>Schedule</span>
          <strong>
            Day {overview.daysElapsed} of {overview.lockedDays}
          </strong>
          <span>{overview.daysRemaining} days remaining →</span>
        </Link>
        <Link href="/demo/scope">
          <span>Next milestone</span>
          <strong>{overview.nextMilestone}</strong>
          <span>See scope →</span>
        </Link>
        <Link href="/demo/findings">
          <span>Findings</span>
          <strong>
            {overview.findings.open} open · {overview.findings.closed} closed
          </strong>
          <span>{overview.findings.deferred} deferred →</span>
        </Link>
      </div>
      <ProseSection
        id="demo-what"
        title="What this sample is"
        links={[
          { label: "How a real engagement runs", href: "/how-it-works" },
          { label: "See the published prices", href: "/pricing" },
        ]}
      >
        <p>
          This is a sample engagement, not a client project. The scope, the
          findings and the timeline are written to show the shape of the work:
          what is locked before a build, what is reported while it runs, and
          what is handed over at the end.
        </p>
        <p>
          The stages are the same ones a real engagement uses. Scope is agreed
          in writing before any code. Progress is reported against the locked
          scope, not against a daily hour count. Findings are ranked by what
          actually blocks the release.
        </p>
        <p>
          A real engagement carries your scope, your people and your dates. The
          sample carries none of those, and it does not claim a result.
        </p>
      </ProseSection>
    </section>
  );
}
