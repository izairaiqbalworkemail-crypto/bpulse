import type { Metadata } from "next";
import { metadataFor } from "@/content/seo-copy";
import { Trail } from "@/components/Trail";
import { ProseSection } from "@/components/ProseSection";
import { StageRail } from "@/components/StageRail";
import { LetterLedger } from "@/components/letter/LetterLedger";
import { getDemoOverview } from "@/content/demo";
import type { RailStage } from "@/content/types";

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
        Scope {overview.scopeVersion} locked · {overview.band} · day{" "}
        {overview.daysElapsed} of {overview.lockedDays} · sample
      </p>

      <div className="mt-10">
        <StageRail
          stages={overview.stages.map((stage): RailStage => {
            const current = "current" in stage && Boolean(stage.current);
            const status = current
              ? "current"
              : stage.done
                ? "complete"
                : "upcoming";
            return { id: stage.id, label: stage.label, status };
          })}
        />
      </div>

      <div className="mt-10">
        <LetterLedger
          lines={overview.stages.map((stage) => {
            const current = "current" in stage && Boolean(stage.current);
            const status = current ? "Current" : stage.done ? "Done" : "Ahead";
            return {
              id: stage.id,
              kicker: status,
              title: stage.label,
              here: current,
            };
          })}
        />
      </div>

      <dl className="mt-12 grid gap-6 md:grid-cols-3">
        <div>
          <dt className="font-plex-mono text-[13px] text-quill/60">Days elapsed</dt>
          <dd className="mt-1 font-plex-mono text-lot-title text-ink">
            {overview.daysElapsed}
          </dd>
        </div>
        <div>
          <dt className="font-plex-mono text-[13px] text-quill/60">Days remaining</dt>
          <dd className="mt-1 font-plex-mono text-lot-title text-ink">
            {overview.daysRemaining}
          </dd>
        </div>
        <div>
          <dt className="font-plex-mono text-[13px] text-quill/60">Next milestone</dt>
          <dd className="mt-1 font-newsreader text-reading text-ink">
            {overview.nextMilestone}
          </dd>
        </div>
        <div>
          <dt className="font-plex-mono text-[13px] text-quill/60">Findings</dt>
          <dd className="mt-1 font-plex-mono text-lot-title text-ink">
            {overview.findings.open} open · {overview.findings.closed} closed
          </dd>
        </div>
      </dl>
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
          what is locked before a build, what is reported while it runs, and what
          is handed over at the end.
        </p>
        <p>
          The stages are the same ones a real engagement uses. Scope is agreed in
          writing before any code. Progress is reported against the locked scope,
          not against a daily hour count. Findings are ranked by what actually
          blocks the release.
        </p>
        <p>
          A real engagement carries your scope, your people and your dates. The
          sample carries none of those, and it does not claim a result.
        </p>
      </ProseSection>
    </section>
  );
}
