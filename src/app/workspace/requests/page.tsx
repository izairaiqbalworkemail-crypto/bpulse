import Link from "next/link";

import { currentClient } from "@/lib/workspace/security";
import { requestItems } from "./items";
import { RequestsList } from "@/components/workspace/RequestsList";
import Access from "../Access";
import styles from "../workspace.module.css";

export const dynamic = "force-dynamic";

const filters = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "closed", label: "Closed" },
] as const;

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const choice = (await searchParams).status;
  const filter = filters.find((item) => item.id === choice)?.id ?? "all";
  const views = await requestItems(client.id);
  const open = views.filter((view) => view.open);
  const closed = views.filter((view) => !view.open);
  const filtered =
    filter === "open" ? open : filter === "closed" ? closed : views;

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Requests</h1>
          <p className={styles.pageSub}>
            {views.length === 100 ? "Latest 100" : views.length + " total"} ·{" "}
            {open.length} open
          </p>
        </div>
      </div>

      <nav className={styles.tabs} aria-label="Filter requests">
        {filters.map((item) => {
          const count =
            item.id === "all"
              ? views.length
              : item.id === "open"
                ? open.length
                : closed.length;
          const active = filter === item.id;
          return (
            <Link
              key={item.id}
              href={"/workspace/requests?status=" + item.id}
              className={`${styles.tab} ${active ? styles.tabActive : ""}`}
              aria-current={active ? "page" : undefined}
            >
              {item.label}
              <span className={styles.tabCount}>{count}</span>
            </Link>
          );
        })}
      </nav>

      <RequestsList
        items={filtered}
        empty={
          filter === "all"
            ? "Your conversations will appear here when you send a request."
            : "No " + filter + " requests."
        }
      />
    </>
  );
}
