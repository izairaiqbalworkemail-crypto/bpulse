import { useState } from "react";

import {
  ApiError,
  getAdminOverview,
  getEnquiries,
  getProjects,
  type AdminOverview,
  type Enquiry,
  type ProjectSummary,
} from "@api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  PageHeader,
  SectionHeader,
  Skeleton,
  humanize,
  relativeTime,
  toneForStatus,
  useAsync,
} from "@ui";

import type { View } from "../App";

export function Overview({ orgId, onNavigate }: { orgId: string; onNavigate: (view: View) => void }) {
  const counters = useAsync<AdminOverview>(() => getAdminOverview(), []);
  const projects = useAsync<ProjectSummary[]>(
    async () => {
      const page = await getProjects({ query: orgId ? { org: orgId } : {} });
      return page.projects ?? [];
    },
    [orgId],
  );
  const enquiries = useAsync<Enquiry[]>(async () => {
    const page = await getEnquiries();
    return page.enquiries ?? [];
  }, []);

  // Only two of these are faults. Colouring every non-zero number would make
  // the whole strip look like an incident.
  const attention: Array<{ label: string; value: number; view: View; tone: "default" | "warn" | "alert" }> =
    counters.data
      ? [
          { label: "New enquiries", value: counters.data.new_enquiries ?? 0, view: "operations", tone: "default" },
          { label: "Pending invitations", value: counters.data.pending_invitations ?? 0, view: "clients", tone: "warn" },
          { label: "Queued email", value: counters.data.outbox_pending ?? 0, view: "delivery", tone: "default" },
          { label: "Dead jobs", value: counters.data.jobs_dead ?? 0, view: "delivery", tone: "alert" },
          { label: "Failed deliveries", value: counters.data.delivery_failures ?? 0, view: "delivery", tone: "alert" },
        ]
      : [];

  const actionable = attention.filter((entry) => entry.value > 0);
  const active = (projects.data ?? []).filter((project) => project.stage === "active");

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="What needs attention"
        description="Counts come from the live system. A failed delivery is shown, never hidden."
        actions={
          <Button variant="secondary" onClick={() => void counters.reload()}>
            Refresh
          </Button>
        }
      />

      {counters.error ? (
        <Card className="page-notice">
          <p className="notice notice--warn">{counters.error}</p>
        </Card>
      ) : null}

      {projects.error ? (
        <Card className="page-notice">
          <p className="notice notice--warn">{projects.error}</p>
        </Card>
      ) : null}

      {counters.loading ? (
        <div className="metrics">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="metric">
              <Skeleton lines={2} />
            </div>
          ))}
        </div>
      ) : (
        <div className="metrics">
          {attention.map((entry) => (
            <button
              key={entry.label}
              type="button"
              className="metric"
              onClick={() => onNavigate(entry.view)}
            >
              <span
                className={`metric__value tabular ${
                  entry.value > 0 ? `metric__value--${entry.tone}` : ""
                }`}
              >
                {entry.value}
              </span>
              <span className="metric__label">{entry.label}</span>
            </button>
          ))}
        </div>
      )}

      {counters.data && actionable.length === 0 ? (
        <Card className="page-notice overview-clear">
          <p className="overview-clear__text">
            <Icon name="check" size={16} />
            Nothing needs attention. No new enquiries, no pending invitations, no queued email and no
            dead jobs.
          </p>
        </Card>
      ) : null}

      <div className="detail-grid">
        <div className="stack stack--lg">
          <section>
            <SectionHeader
              title="Active projects"
              description="Projects currently in scoping or active."
              action={
                <Button variant="ghost" size="sm" onClick={() => onNavigate("projects")}>
                  All projects
                </Button>
              }
            />
            <Card padded={false}>
              {projects.loading ? (
                <div className="stack stack--sm" style={{ padding: 20 }}>
                  <Skeleton lines={2} />
                  <Skeleton lines={2} />
                </div>
              ) : active.length === 0 ? (
                <EmptyState
                  icon={<Icon name="projects" size={18} />}
                  title="No active project"
                  body="Start a project from an enquiry when the work is agreed."
                />
              ) : (
                <ul className="notice-list">
                  {active.map((project) => (
                    <li key={project.id} className="notice-list__item">
                      <div className="notice-list__text">
                        <p className="notice-list__title">{project.name}</p>
                        <p className="notice-list__meta mono">{project.reference}</p>
                      </div>
                      <div className="cluster" style={{ gap: 6 }}>
                        <Badge tone={toneForStatus(project.health)} dot>
                          {humanize(project.health)}
                        </Badge>
                        <Badge tone="neutral">
                          {project.milestones_done ?? 0}/{project.milestones_total ?? 0}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionHeader
              title="Newest enquiries"
              description="An enquiry is not an account. Consent creates a pending registration only."
              action={
                <Button variant="ghost" size="sm" onClick={() => onNavigate("operations")}>
                  All enquiries
                </Button>
              }
            />
            <Card padded={false}>
              {enquiries.loading ? (
                <div className="stack stack--sm" style={{ padding: 20 }}>
                  <Skeleton lines={2} />
                </div>
              ) : (enquiries.data ?? []).length === 0 ? (
                <EmptyState title="No enquiries yet" />
              ) : (
                <ul className="notice-list">
                  {(enquiries.data ?? []).slice(0, 5).map((enquiry) => (
                    <li key={enquiry.id} className="notice-list__item">
                      <div className="notice-list__text">
                        <p className="notice-list__title">
                          {enquiry.name}
                          <span className="notice-list__sub">
                            {enquiry.company ?? "No company"}
                          </span>
                        </p>
                        <p className="notice-list__meta">
                          <span className="mono">{enquiry.reference}</span> ·{" "}
                          {relativeTime(enquiry.created_at)}
                        </p>
                      </div>
                      <Badge tone={toneForStatus(enquiry.status)}>{humanize(enquiry.status)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </div>

        <div className="stack stack--lg">
          <section>
            <SectionHeader title="Platform" description="Accounts and access in flight." />
            <Card>
              <dl className="kv">
                <div className="kv__row">
                  <dt className="kv__label">Active organizations</dt>
                  <dd className="kv__value tabular">{counters.data?.active_organizations ?? 0}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Awaiting verification</dt>
                  <dd className="kv__value tabular">{counters.data?.pending_registrations ?? 0}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Ready jobs</dt>
                  <dd className="kv__value tabular">{counters.data?.jobs_ready ?? 0}</dd>
                </div>
              </dl>
            </Card>
          </section>
        </div>
      </div>
    </>
  );
}
