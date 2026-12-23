import Link from "next/link";
export const metadata={robots:{index:false,follow:false,nocache:true}};
import { StageRail } from "@/components/StageRail";
import type { RailStage } from "@/content/types";
import { demoBanner, demoViews } from "@/content/demo";
import { getPortalOverview } from "@/lib/portal/seed";

export const dynamic = "force-dynamic";

/**
 * The client workspace. A real application shell, not a marketing page.
 * Every value is seeded sample data and is labelled as such.
 */
export default function PortalOverviewPage() {
  const overview = getPortalOverview();

  const stats = [
    { label: "Days elapsed", value: String(overview.daysElapsed) },
    { label: "Days remaining", value: String(overview.daysRemaining) },
    { label: "Open findings", value: String(overview.findings.open) },
    { label: "Closed findings", value: String(overview.findings.closed) },
  ];

  return (
    <div className="em-app">
      <div className="em-app-bar">
        <div className="em-shell em-app-bar-inner">
          <span className="em-app-title">Portal</span>
          <nav aria-label="Portal views" className="em-app-nav">
            {demoViews.slice(0, 5).map((view, index) => (
              <Link href={index===0?"/portal":"/demo/"+view.slug}
                key={view.slug}
                className={index === 0 ? "em-app-link is-on" : "em-app-link"}
              >
                {view.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <div className="em-shell em-app-body">
        <p className="em-sample">Sample · {demoBanner}</p>

        <div className="em-app-head em-mt-sm">
          <div>
            <p className="em-label">{overview.client}</p>
            <h1 className="em-app-h1 em-mt-sm">{overview.engagement}</h1>
            <p className="em-app-sub">
              Scope {overview.scopeVersion} locked · {overview.band} · day{" "}
              {overview.daysElapsed} of {overview.lockedDays}
            </p>
          </div>
          <Link href="/demo" className="em-btn em-btn-ghost em-btn-sm">
            Open the full demo
          </Link>
        </div>

        <div className="em-app-grid">
          {stats.map((stat) => (
            <div key={stat.label} className="em-app-card">
              <p className="em-app-card-label">{stat.label}</p>
              <p className="em-app-card-value">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="em-app-card em-mt-sm">
          <p className="em-app-card-label">Stages</p>
          <div className="em-mt-sm">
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
        </div>

        <div className="em-app-card em-mt-sm">
          <p className="em-app-card-label">Next milestone</p>
          <p className="em-app-card-body">{overview.nextMilestone}</p>
        </div>

        <p className="em-note">
          This workspace is seeded sample data. No live engagement is shown.
          A real portal is provisioned when a Close is signed.
        </p>
      </div>
    </div>
  );
}