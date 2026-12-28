import { HandoverDownload } from "@/components/workspace/ProjectCollection";
import c from "@/components/workspace/collection.module.css";
import { notFound } from "next/navigation";

import { currentClient } from "@/lib/workspace/security";
import { formatDay } from "@/lib/workspace/format";
import { getProjectHandover } from "@/lib/platform/queries";
import Access from "../../../Access";
import styles from "../../../workspace.module.css";

export const dynamic = "force-dynamic";

const AREA_LABEL: Record<string, string> = {
  repository: "Source repository",
  hosting: "Hosting",
  domain: "Domain",
  accounts: "Application accounts",
  database: "Database",
  documentation: "Documentation",
  third_party: "Third-party services",
  deployment: "Going live",
  maintenance: "Maintenance",
  issues: "Outstanding issues",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Not started",
  in_progress: "In progress",
  transferred: "Transferred to you",
  not_applicable: "Not applicable",
};

const STATUS_CLASS: Record<string, string> = {
  transferred: "handoverStatusDone",
  in_progress: "handoverStatusActive",
};

export default async function HandoverPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectHandover(client.id, id);
  if (!data) notFound();

  const { items } = data;
  const applicable = items.filter(
    (item) => item.status !== "not_applicable"
  ).length;
  const transferred = items.filter(
    (item) => item.status === "transferred"
  ).length;

  return (
    <div className={c.handover}>
      <div className={c.summary}>
        <p>
          {applicable
            ? `${transferred} of ${applicable} areas transferred to you.`
            : items.length
              ? "No transfers are required."
              : "The handover checklist has not been started."}
        </p>
        {items.length > 0 && (
          <HandoverDownload
            summary={[
              data.engagement.name,
              ...items.map((item) =>
                [
                  AREA_LABEL[item.area] ?? item.area,
                  item.label,
                  STATUS_LABEL[item.status] ?? item.status,
                  item.ownerParty,
                  formatDay(item.updatedAt),
                ]
                  .filter(Boolean)
                  .join(" · ")
              ),
            ].join("\n\n")}
          />
        )}
        {applicable > 0 && (
          <progress
            aria-label="Areas transferred"
            max={applicable}
            value={transferred}
          />
        )}
      </div>
      {items.length ? (
        items.map((item) => (
          <section key={item.id} className={styles.handoverLine}>
            <div className={styles.handoverHead}>
              <div>
                <h2 className={styles.handoverTitle}>
                  {AREA_LABEL[item.area] ?? item.area}
                </h2>
                <p className={styles.handoverLabel}>{item.label}</p>
              </div>
              <span
                className={`${styles.handoverStatus} ${styles[STATUS_CLASS[item.status] ?? ""] ?? ""}`}
              >
                {STATUS_LABEL[item.status] ?? item.status}
              </span>
            </div>
            {item.instructions ? (
              <p className={styles.handoverNote}>{item.instructions}</p>
            ) : null}
            <p className={styles.handoverMeta}>
              {item.ownerParty
                ? `Responsible · ${item.ownerParty}`
                : "Responsible party not set"}
              {item.credentialRef
                ? ` · Credentials · ${item.credentialRef}`
                : ""}
              {item.updatedAt ? ` · updated ${formatDay(item.updatedAt)}` : ""}
            </p>
          </section>
        ))
      ) : (
        <p className={styles.entryText} style={{ padding: "18px 0" }}>
          When the project moves toward handover, the studio lists what you own,
          what is still with them and how to take it over.
        </p>
      )}
    </div>
  );
}
