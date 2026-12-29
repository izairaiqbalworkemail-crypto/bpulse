import { useEffect, useMemo, useState } from "react";

import { getAdminDeliveries, getAdminOverview, getAdminReviews, type Delivery as EmailDelivery, type ReviewRow } from "@api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  PageHeader,
  SectionHeader,
  Skeleton,
  absoluteTime,
  humanize,
  relativeTime,
  toneForStatus,
  useAsync,
} from "@ui";

type QueueFilter = "attention" | "awaiting_client" | "changes_requested" | "approved" | "all";

const QUEUE_LABELS: Record<QueueFilter, string> = {
  attention: "Needs attention",
  awaiting_client: "Awaiting client",
  changes_requested: "Changes requested",
  approved: "Approved",
  all: "All",
};

// A submitted version older than this is overdue: the client has not
// reviewed it and it deserves a nudge.
const OVERDUE_DAYS = 5;

export function Delivery({
  founder,
  orgId,
  onOpenProject,
}: {
  orgId: string;
  founder:boolean;
  onOpenProject: (projectId: string) => void;
}) {
  const [showAllDeliveries, setShowAllDeliveries] = useState(false);
  const reviews = useAsync<ReviewRow[]>(
    async () => {
      if (!orgId) return [];
      const page = await getAdminReviews({ query: { org: orgId } });
      return page.reviews ?? [];
    },
    [orgId],
  );
  useEffect(() => {
    const onLive = () => reviews.reload();
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [reviews]);
  const [filter, setFilter] = useState<QueueFilter>("attention");

  const now = Date.now();
  const rows = useMemo(() => {
    const all = reviews.data ?? [];
    const isOverdue = (row: ReviewRow) =>
      row.status === "submitted" &&
      now - new Date(row.submitted_at).getTime() > OVERDUE_DAYS * 24 * 3600 * 1000;
    switch (filter) {
      case "awaiting_client":
        return all.filter((row) => row.status === "submitted");
      case "changes_requested":
        return all.filter((row) => row.status === "changes_requested");
      case "approved":
        return all.filter((row) => row.status === "approved");
      case "attention":
        return all.filter((row) => row.status === "changes_requested" || isOverdue(row));
      default:
        return all;
    }
  }, [reviews.data, filter, now]);

  const counts = useMemo(() => {
    const all = reviews.data ?? [];
    const isOverdue = (row: ReviewRow) =>
      row.status === "submitted" &&
      now - new Date(row.submitted_at).getTime() > OVERDUE_DAYS * 24 * 3600 * 1000;
    return {
      attention: all.filter((row) => row.status === "changes_requested" || isOverdue(row)).length,
      awaiting_client: all.filter((row) => row.status === "submitted").length,
      changes_requested: all.filter((row) => row.status === "changes_requested").length,
      approved: all.filter((row) => row.status === "approved").length,
      all: all.length,
    };
  }, [reviews.data, now]);

  const deliveries = useAsync<EmailDelivery[]>(
    async () => {
      const page = await getAdminDeliveries({ query: orgId ? { org: orgId } : {} });
      return page.deliveries ?? [];
    },
    [orgId],
  );

  const counters = useAsync<{
    pending: number;
    ready: number;
    dead: number;
    failures: number;
  }>(
    async () => {
      if (!founder) return {pending:0,ready:0,dead:0,failures:0};
      const data = await getAdminOverview();
      return {
        pending: data.outbox_pending ?? 0,
        ready: data.jobs_ready ?? 0,
        dead: data.jobs_dead ?? 0,
        failures: data.delivery_failures ?? 0,
      };
    },
    [founder],
  );

  const tiles: Array<{ label: string; value: number; tone: "default" | "warn" | "alert" }> = [
    { label: "Outbox pending", value: counters.data?.pending ?? 0, tone: "default" },
    { label: "Jobs ready", value: counters.data?.ready ?? 0, tone: "default" },
    { label: "Dead jobs", value: counters.data?.dead ?? 0, tone: "alert" },
    { label: "Failed deliveries", value: counters.data?.failures ?? 0, tone: "alert" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Delivery"
        title="Delivery queue"
        description="Every deliverable's current version across this organization, and the email ledger beneath it."
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              void reviews.reload();
              void deliveries.reload();
            }}
          >
            Refresh
          </Button>
        }
      />

      <section>
        <div className="queue-tabs" role="tablist" aria-label="Review queue filters">
          {(Object.keys(QUEUE_LABELS) as QueueFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`queue-tab${filter === key ? " queue-tab--active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {QUEUE_LABELS[key]}
              <span className="queue-tab__count tabular">{counts[key]}</span>
            </button>
          ))}
        </div>
        <Card padded={false}>
          {reviews.loading ? (
            <div className="stack stack--sm" style={{ padding: 20 }}>
              <Skeleton lines={2} />
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<Icon name="delivery" size={18} />}
              title={filter === "attention" ? "Nothing needs attention" : "Nothing here"}
              body={
                filter === "attention"
                  ? "No review is overdue and no change request is waiting on the studio."
                  : "Submissions appear here the moment they exist."
              }
            />
          ) : (
            <ul className="queue-list">
              {rows.map((row) => {
                const overdue =
                  row.status === "submitted" &&
                  now - new Date(row.submitted_at).getTime() > OVERDUE_DAYS * 24 * 3600 * 1000;
                return (
                  <li key={row.version_id} className="queue-row">
                    <div className="queue-row__text">
                      <p className="queue-row__title">
                        {row.title}
                        <span className="queue-row__version tabular">v{row.number}</span>
                      </p>
                      <p className="queue-row__meta">
                        {row.project_name} · {row.project_reference} · submitted{" "}
                        <span title={absoluteTime(row.submitted_at)}>{relativeTime(row.submitted_at)}</span>
                        {row.last_review_note
                          ? ` · ${row.last_review_actor || "Client"}: “${row.last_review_note}”`
                          : ""}
                      </p>
                    </div>
                    <div className="cluster" style={{ gap: 8 }}>
                      {overdue ? <Badge tone="coral">Overdue</Badge> : null}
                      <Badge tone={toneForStatus(row.status)} dot>
                        {row.status === "submitted" ? "Awaiting client" : humanize(row.status)}
                      </Badge>
                      <Button variant="ghost" size="sm" onClick={() => onOpenProject(row.project_id)}>
                        Open
                        <Icon name="arrowRight" size={13} />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>

      {founder && counters.data && <> <SectionHeader
        title="Platform"
        description="Delivery health across every organization, not just the selected one."
      />
      <div className="metrics metrics--four">
        {tiles.map((tile) => (
          <div key={tile.label} className="metric">
            <span
              className={`metric__value tabular ${tile.value > 0 ? `metric__value--${tile.tone}` : ""}`}
            >
              {tile.value}
            </span>
            <span className="metric__label">{tile.label}</span>
          </div>
        ))}
      </div>

      </>}
      <section style={{ marginTop: "var(--s-7)" }}>
        <SectionHeader
          title="Deliveries"
          description="The provider's state for this organization, not ours. Queued and accepted are not delivery."
        />
        <Card padded={false}>
          {deliveries.loading ? (
            <div className="stack stack--sm" style={{ padding: 20 }}>
              <Skeleton lines={2} />
              <Skeleton lines={2} />
            </div>
          ) : (deliveries.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Icon name="delivery" size={18} />}
              title="Nothing sent yet"
              body="A delivery appears here the moment a message or update is emailed."
            />
          ) : (
            <>
              <div className="table-wrap" tabIndex={0} aria-label="Delivery ledger">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Recipient</th>
                      <th scope="col">Template</th>
                      <th scope="col">Status</th>
                      <th scope="col">Attempts</th>
                      <th scope="col" className="table__end">
                        When
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(showAllDeliveries ? deliveries.data ?? [] : (deliveries.data ?? []).slice(0, 8)).map((delivery) => (
                      <tr key={delivery.id}>
                        <td className="mono">{delivery.recipient || "Not recorded"}</td>
                        <td>{delivery.template}</td>
                        <td>
                          <Badge tone={toneForStatus(delivery.status)} dot>
                            {humanize(delivery.status)}
                          </Badge>
                          {delivery.last_error ? (
                            <span className="table__secondary">{delivery.last_error}</span>
                          ) : null}
                        </td>
                        <td className="tabular">{delivery.attempts}</td>
                        <td className="table__end">
                          <span title={absoluteTime(delivery.sent_at ?? delivery.created_at)}>
                            {relativeTime(delivery.sent_at ?? delivery.created_at)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(deliveries.data ?? []).length > 8 ? (
                <div style={{ padding: "12px 16px" }}>
                  <Button variant="ghost" size="sm" onClick={() => setShowAllDeliveries((open) => !open)}>
                    {showAllDeliveries
                      ? "Show recent deliveries"
                      : `Show all ${(deliveries.data ?? []).length} deliveries`}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </Card>
      </section>
    </>
  );
}
