import Link from "next/link";
import type { ReactNode } from "react";

import { formatDay } from "@/lib/workspace/format";
import type { RequestView } from "@/lib/workspace/projection";
import { Icon } from "./Icon";
import { StatusPill } from "./StatusPill";
import styles from "@/app/workspace/workspace.module.css";

function engineerLabel(request: RequestView) {
  return request.representativeName ?? "Unassigned";
}

/**
 * The request list: a dense table on desktop, cards on mobile. The whole row
 * is one link, so the target is as large as the row.
 */
export function RequestsList({ requests, empty }: { requests: RequestView[]; empty?: ReactNode }) {
  if (!requests.length) return <>{empty ?? <p className={styles.feedEmpty}>No requests yet.</p>}</>;

  return (
    <>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Request</th>
            <th scope="col">Status</th>
            <th scope="col">Engineer</th>
            <th scope="col">Updated</th>
            <th scope="col">
              <span className={styles.srOnly}>Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request.id} className={styles.tableRow}>
              <td>
                <span className={styles.cellRef}>{request.reference}</span>
                <Link className={styles.cellTitle} href={"/workspace/requests/" + request.id}>
                  {request.title}
                </Link>
              </td>
              <td>
                <span className={styles.convSide}>
                  {request.unread ? <span className={styles.unreadBadge}>{request.unread}</span> : null}
                  <StatusPill status={request.status} label={request.line.label} />
                </span>
              </td>
              <td className={styles.cellMute}>{engineerLabel(request)}</td>
              <td className={styles.cellMute}>{formatDay(request.updatedAt)}</td>
              <td className={styles.cellRight}>
                <Icon name="chevron" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={styles.cardList}>
        {requests.map((request) => (
          <Link
            key={request.id}
            className={styles.cardRow}
            href={"/workspace/requests/" + request.id}
          >
            <span className={styles.cardRowTop}>
              <span className={styles.cellRef}>{request.reference}</span>
              <span className={styles.convSide}>
                {request.unread ? <span className={styles.unreadBadge}>{request.unread}</span> : null}
                <StatusPill status={request.status} label={request.line.label} />
              </span>
            </span>
            <span className={styles.cardRowTitle}>{request.title}</span>
            <span className={styles.cardRowMeta}>
              {engineerLabel(request)} · updated {formatDay(request.updatedAt)}
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
