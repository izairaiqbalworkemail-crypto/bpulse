import { currentClient } from "@/lib/workspace/security";
import {
  listClientNotifications,
  listClientProjects,
} from "@/lib/platform/queries";
import { formatDateTime } from "@/lib/workspace/format";
import { requestItems } from "../requests/items";
import Access from "../Access";
import { Inbox, type Entry } from "./Inbox";

export default async function InboxPage() {
  const client = await currentClient();
  if (!client) return <Access />;
  const [threads, notices, projects] = await Promise.all([
    requestItems(client.id),
    listClientNotifications(client.id, 100),
    listClientProjects(client.id),
  ]);
  const entries: Entry[] = threads.map((t) => ({
    id: t.id,
    href: "/workspace/requests/" + t.id,
    title: t.title,
    detail: t.preview,
    source: t.reference + " · " + t.status + (t.stale ? " · Sync pending" : ""),
    at: t.updated,
    date: t.date,
    action: t.needsReply,
    unread: t.unread > 0,
    kind: "message",
  }));
  const reviews = new Set<string>();
  for (const p of projects) {
    if (!p.readyDeliverables) continue;
    const href = "/workspace/projects/" + p.id + "/deliverables";
    reviews.add(href);
    entries.push({
      id: p.id,
      href,
      title: p.name,
      detail: p.readyDeliverables + " ready to review",
      source: "Delivery",
      at: "",
      date: "",
      action: true,
      unread: false,
      kind: "review",
    });
  }
  for (const n of notices) {
    const href =
      n.href?.startsWith("/workspace/") && !n.href.includes("\\")
        ? n.href
        : "/workspace/notifications";
    const route = href.split(/[?#]/)[0];
    const thread =
      n.kind === "message" &&
      entries.find((e) => e.kind === "message" && e.href === route);
    const review =
      n.kind === "deliverable" &&
      reviews.has(route) &&
      entries.find((e) => e.href === route);
    const existing = thread || review;
    if (existing) {
      existing.noticeIds = [...(existing.noticeIds ?? []), n.id];
      if (!n.readAt) existing.unread = true;
      if (review && n.createdAt.toISOString() > existing.at) {
        existing.date = formatDateTime(n.createdAt);
        existing.at = n.createdAt.toISOString();
      }
      continue;
    }
    entries.push({
      id: n.id,
      noticeIds: [n.id],
      href,
      title: n.title,
      detail: n.body ?? "",
      source: n.kind.replaceAll("_", " "),
      date: formatDateTime(n.createdAt),
      at: n.createdAt.toISOString(),
      action: false,
      unread: !n.readAt,
      kind: "notice",
    });
  }
  entries.sort(
    (a, b) => Number(b.action) - Number(a.action) || b.at.localeCompare(a.at)
  );
  return <Inbox entries={entries} />;
}
