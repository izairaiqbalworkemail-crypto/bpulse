import { customerAddress } from "@/lib/platform/record-scope";
import { sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { staffUnreadTotal } from "@/lib/admin/conversation";
import { syncOverview } from "@/lib/workspace/sync";

/**
 * The operational overview.
 *
 * Every number is counted from the database on the request. Nothing is cached,
 * nothing is estimated, and a stage that cannot be counted says so instead of
 * showing a plausible zero.
 */
export type OverviewStat = {
  id: string;
  label: string;
  value: number | null;
  note: string;
  href: string;
  /** Needs a human today. */
  hot: boolean;
};

export type ActivityKind = "enquiry" | "reply" | "lead";

export type ActivityItem = {
  id: string;
  kind: ActivityKind;
  at: string;
  title: string;
  detail: string | null;
};

export type Overview = {
  stats: OverviewStat[];
  activity: ActivityItem[];
  syncAvailable: boolean;
  checkedAt: string;
};

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

async function scalar(query: Promise<unknown>): Promise<number | null> {
  try {
    const rows = (await query) as unknown;
    const list = Array.isArray(rows) ? rows : ((rows as { rows?: unknown[] })?.rows ?? []);
    const first = list[0] as Record<string, unknown> | undefined;
    if (!first) return null;
    const raw = first.n ?? first.count ?? Object.values(first)[0];
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export async function getNavCounts(): Promise<{ inbox: number; follow: number; conversations: number }> {
  const open = sql`${sql.raw("s.status")} <> 'closed'`;
  const [inbox, follow, conversations] = await Promise.all([
    scalar(
      getDb().execute(sql`
        select count(*)::int as n
        from submissions s
        where ${customerAddress(sql`s.email`)} and s.outcome = 'new' and ${open}
      `),
    ),
    scalar(
      getDb().execute(sql`
        select count(*)::int as n
        from submission_lead l
        join submissions s on s.id = l.submission_id
        where ${customerAddress(sql`s.email`)} and l.next_action_at is not null
          and l.next_action_at < ${startOfToday().toISOString()}
          and ${open}
      `),
    ),
    staffUnreadTotal().catch(() => 0),
  ]);
  return { inbox: inbox ?? 0, follow: follow ?? 0, conversations: conversations ?? 0 };
}

export async function getOverview(): Promise<Overview> {
  const db = getDb();
  const since = new Date(Date.now() - 30 * 86_400_000);

  const [newEnquiries, unassigned, overdue, proposals, won, openConversations, unreadConversations, activity] = await Promise.all([
    scalar(
      db.execute(sql`
        select count(*)::int as n from submissions s
        where ${customerAddress(sql`s.email`)} and s.outcome = 'new' and s.status <> 'closed'
      `),
    ),
    scalar(
      db.execute(sql`
        select count(*)::int as n
        from submissions s
        left join submission_lead l on l.submission_id = s.id
        where ${customerAddress(sql`s.email`)} and s.status <> 'closed'
          and (l.owner is null or l.owner = '')
      `),
    ),
    scalar(
      db.execute(sql`
        select count(*)::int as n
        from submission_lead l
        join submissions s on s.id = l.submission_id
        where ${customerAddress(sql`s.email`)} and l.next_action_at is not null
          and l.next_action_at < ${startOfToday().toISOString()}
          and s.status <> 'closed'
      `),
    ),
    scalar(
      db.execute(sql`
        select count(*)::int as n
        from submission_lead l
        join submissions s on s.id = l.submission_id
        where ${customerAddress(sql`s.email`)} and l.proposal_status = 'sent' and s.status <> 'closed'
      `),
    ),
    scalar(
      db.execute(sql`
        select count(*)::int as n from submissions s
        where ${customerAddress(sql`s.email`)} and outcome = 'paid' and created_at >= ${since.toISOString()}
      `),
    ),
    scalar(db.execute(sql`select count(*)::int as n from client_conversations c join submissions s on s.id=c.submission_id where ${customerAddress(sql`s.email`)} and c.status = 'open'`)),
    scalar(db.execute(sql`select count(distinct submission_id)::int as n from conversation_messages m join submissions s on s.id=m.submission_id where ${customerAddress(sql`s.email`)} and sender_type = 'client' and read_at is null`)),
    db
      .execute(sql`
        select * from (
          select 'enquiry'::text as kind,
                 s.id::text as id,
                 s.created_at as at,
                 s.type as title,
                 coalesce(s.email, s.source) as detail
          from submissions s
          where ${customerAddress(sql`s.email`)} and s.status <> 'closed'
          union all
          select 'reply'::text,
                 r.submission_id::text,
                 r.created_at,
                 r.subject,
                 r.delivery
          from conversation_messages r join submissions s on s.id=r.submission_id
          where ${customerAddress(sql`s.email`)} and r.sender_type = 'studio'
          union all
          select 'lead'::text,
                 l.submission_id::text,
                 l.updated_at,
                 coalesce(l.qualification, 'lead updated'),
                 l.owner
          from submission_lead l join submissions s on s.id=l.submission_id
          where ${customerAddress(sql`s.email`)}
        ) t
        order by at desc
        limit 14
      `)
      .then((rows) => (Array.isArray(rows) ? rows : ((rows as { rows?: unknown[] }).rows ?? [])))
      .catch(() => [] as unknown[]),
  ]);

  let syncFailures: number | null = null;
  let syncAvailable = false;
  try {
    const sync = await syncOverview(1);
    syncFailures = Number(sync.failed ?? 0);
    syncAvailable = true;
  } catch {
    // Migration 0010 may not be applied yet. Report it as unavailable, not zero.
    syncAvailable = false;
  }

  const stats: OverviewStat[] = [
    {
      id: "new",
      label: "New enquiries",
      value: newEnquiries,
      note: "Awaiting a first read",
      href: "/admin/inbox?outcome=new",
      hot: (newEnquiries ?? 0) > 0,
    },
    {
      id: "unassigned",
      label: "Unassigned leads",
      note: "No owner yet",
      value: unassigned,
      href: "/admin/pipeline?owner=",
      hot: (unassigned ?? 0) > 0,
    },
    {
      id: "overdue",
      label: "Overdue follow-ups",
      value: overdue,
      note: "Next action date has passed",
      href: "/admin/follow-ups?due=overdue",
      hot: (overdue ?? 0) > 0,
    },
    {
      id: "proposals",
      label: "Proposals awaiting decision",
      value: proposals,
      note: "Sent, not yet accepted or declined",
      href: "/admin/pipeline?proposal=sent",
      hot: false,
    },
    {
      id: "won",
      label: "Won in 30 days",
      value: won,
      note: "Outcome paid",
      href: "/admin/analytics",
      hot: false,
    },
    { id: "openConversations", label: "Open conversations", value: openConversations,
      note: "Across client requests", href: "/admin/conversations?filter=open", hot: false },
    { id: "unreadConversations", label: "Unread conversations", value: unreadConversations,
      note: "With unread client messages", href: "/admin/conversations?filter=unread", hot: (unreadConversations ?? 0) > 0 },
    {
      id: "sync",
      label: "Synchronization failures",
      value: syncAvailable ? syncFailures : null,
      note: !syncAvailable
        ? "Not available on this deployment"
        : (syncFailures ?? 0) > 0
          ? "Kept projection needs attention"
          : "No failed projections",
      href: "/admin/sync",
      hot: (syncFailures ?? 0) > 0,
    },
  ];

  const items: ActivityItem[] = activity.map((row) => {
    const record = row as Record<string, unknown>;
    const kind = String(record.kind ?? "enquiry") as ActivityKind;
    return {
      id: String(record.id ?? ""),
      kind: kind === "reply" || kind === "lead" ? kind : "enquiry",
      at: record.at instanceof Date ? record.at.toISOString() : String(record.at ?? ""),
      title: String(record.title ?? "Enquiry"),
      detail: record.detail == null ? null : String(record.detail),
    };
  });

  return { stats, activity: items, syncAvailable, checkedAt: new Date().toISOString() };
}
