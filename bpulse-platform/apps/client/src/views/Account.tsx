import { useState } from "react";

import {
  ApiError,
  getWorkspaceNotificationPreferences,
  putWorkspaceNotificationPreferences,
  deleteAuthSessionsById,
  getAuthSessions,
  getWorkspaceNotifications,
  postWorkspaceNotificationsByIdRead,
  type Session,
} from "@api";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Icon,
  PageHeader,
  SectionHeader,
  Skeleton,
  absoluteTime,
  humanize,
  relativeTime,
  useAsync,
  useToast,
} from "@ui";

export function Account({
  session,
  onSignOut,
  onOpenHref,
}: {
  session: Session;
  onSignOut: () => void;
  onOpenHref?: (href: string | undefined) => void;
}) {
  const toast = useToast();
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);

  const sessions = useAsync(async () => {
    const page = await getAuthSessions();
    return page.sessions ?? [];
  }, []);

  const notifications = useAsync(async () => {
    const page = await getWorkspaceNotifications();
    return page.notifications ?? [];
  }, []);

  const revoke = async (id: string) => {
    setBusy(true);
    try {
      await deleteAuthSessionsById(id);
      sessions.setData((current) => (current ?? []).filter((entry) => entry.id !== id));
      toast("success", "Session revoked");
    } catch (error) {
      toast("danger", "Could not revoke that session", error instanceof ApiError ? error.message : undefined);
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const markRead = async (id: string) => {
    notifications.setData((current) =>
      (current ?? []).map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
    await postWorkspaceNotificationsByIdRead(id).catch(() => undefined);
  };

  const unread = (notifications.data ?? []).filter((item) => !item.read).length;

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Your account"
        description="Who you are, where you are signed in, and how to close a session."
      />

      <div className="detail-grid">
        <div className="stack stack--lg">
          <section>
            <SectionHeader title="Profile" description="This is the identity the studio knows you by." />
            <Card>
              <dl className="kv">
                <div className="kv__row">
                  <dt className="kv__label">Name</dt>
                  <dd className="kv__value">{session.name || "Not set"}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Email</dt>
                  <dd className="kv__value">{session.email || "Not verified"}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Access</dt>
                  <dd className="kv__value">{humanize(session.kind ?? "client")}</dd>
                </div>
                <div className="kv__row">
                  <dt className="kv__label">Session expires</dt>
                  <dd className="kv__value">{absoluteTime(session.expires)}</dd>
                </div>
              </dl>
            </Card>
          </section>

          <section>
            <SectionHeader
              title="Active sessions"
              description="Every session is listed with where it was seen. Revoking one is immediate."
              action={
                <Button variant="ghost" size="sm" onClick={() => void sessions.reload()}>
                  Refresh
                </Button>
              }
            />
            <Card padded={false}>
              {sessions.loading ? (
                <div className="stack stack--sm" style={{ padding: 20 }}>
                  <Skeleton lines={2} />
                  <Skeleton lines={2} />
                </div>
              ) : (sessions.data ?? []).length === 0 ? (
                <EmptyState title="No other sessions" body="Only this session is open." />
              ) : (
                <ul className="notice-list">
                  {(sessions.data ?? []).map((entry) => (
                    <li key={entry.id} className="notice-list__item">
                      <div className="notice-list__text">
                        <p className="notice-list__title">
                          {describeAgent(entry.user_agent)}
                          {entry.current ? <Badge tone="green">This session</Badge> : null}
                        </p>
                        <p className="notice-list__meta">
                          {entry.ip ? `${entry.ip} · ` : ""}
                          opened {relativeTime(entry.created_at)} · seen {relativeTime(entry.last_seen_at)}
                        </p>
                      </div>
                      {entry.current ? (
                        <Button variant="ghost" size="sm" onClick={() => setConfirmOut(true)}>
                          Sign out
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={busy && pending === entry.id}
                          onClick={() => entry.id && setPending(entry.id)}
                        >
                          Revoke
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionHeader title="Notification activity" description="Notices this account has received." />
            <Card padded={false}>
              {notifications.loading ? (
                <div className="stack stack--sm" style={{ padding: 20 }}>
                  <Skeleton lines={2} />
                  <Skeleton lines={2} />
                </div>
              ) : (notifications.data ?? []).length === 0 ? (
                <EmptyState title="No notices yet" />
              ) : (
                <ul className="notice-list">
                  {(notifications.data ?? []).slice(0, 8).map((item) => (
                    <li key={item.id} className="notice-list__item">
                      <button
                        type="button"
                        className="notice-list__text notice-list__open"
                        onClick={() => {
                          void markRead(item.id);
                          onOpenHref?.(item.href ?? undefined);
                        }}
                      >
                        <p className="notice-list__title">
                          {item.title}
                          {item.read ? null : <Badge tone="blue">Unread</Badge>}
                        </p>
                        {item.body ? <p className="notice-list__body">{item.body}</p> : null}
                        <p className="notice-list__meta">{relativeTime(item.created_at)}</p>
                      </button>
                      {item.read ? null : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="row-action"
                          onClick={() => void markRead(item.id)}
                        >
                          Mark read
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </div>

        <div className="stack stack--lg">
          <section>
            <SectionHeader title="Security" />
            <Card>
              <ul className="plain-list">
                <li>
                  <Icon name="check" size={14} />
                  <span>Sign-in is a single-use link. There is no password to reuse.</span>
                </li>
                <li>
                  <Icon name="check" size={14} />
                  <span>Sessions are stored as a digest. A database read cannot forge one.</span>
                </li>
                <li>
                  <Icon name="check" size={14} />
                  <span>Access to a project requires participation on that project.</span>
                </li>
              </ul>
              <Button variant="danger" block onClick={() => setConfirmOut(true)} className="stack-gap">
                Sign out
              </Button>
            </Card>
          </section>

          <section>
            <SectionHeader
              title="Notification preferences"
              description="Security mail for sign-in, invitations and sessions is always sent. Project mail is optional."
            />
            <Card>
              <PreferenceToggles />
              <p className="muted" style={{ marginTop: 12 }}>
                {unread} unread notice{unread === 1 ? "" : "s"} in this workspace.
              </p>
            </Card>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={pending !== null}
        onDismiss={() => setPending(null)}
        onConfirm={() => pending && void revoke(pending)}
        title="Revoke this session?"
        body="The device will be signed out immediately. It will need a new sign-in link to return."
        confirmLabel="Revoke session"
        busy={busy}
      />

      <ConfirmDialog
        open={confirmOut}
        onDismiss={() => setConfirmOut(false)}
        onConfirm={() => {
          setConfirmOut(false);
          onSignOut();
        }}
        title="Sign out?"
        body="You will need a new sign-in link to come back."
        confirmLabel="Sign out"
        tone="primary"
      />
    </>
  );
}

const OPTIONAL_EVENTS = [
  { id: "reminder.optional", label: "Optional reminders" },
  { id: "message.created", label: "New messages" },
  { id: "deliverable.submitted", label: "Deliveries ready for review" },
  { id: "deliverable.reviewed", label: "Review outcomes" },
  { id: "document.published", label: "Published documents" },
  { id: "update.published", label: "Journal updates" },
  { id: "milestone.updated", label: "Milestone changes" },
  { id: "handover.confirmed", label: "Handover confirmation" },
];

function PreferenceToggles() {
  const toast = useToast();
  const prefs = useAsync(() => getWorkspaceNotificationPreferences(), []);
  const [saving,setSaving] = useState(false);
  const enabled = (eventType: string, channel: "email" | "in_app") =>
    prefs.data?.preferences.find(row=>row.event_type===eventType)?.[channel] ?? (eventType !== "reminder.optional");

  async function save(change: Parameters<typeof putWorkspaceNotificationPreferences>[0]) {
    setSaving(true);
    try {
      await putWorkspaceNotificationPreferences(change);
      prefs.reload();
      toast("success", "Preference saved");
    } catch {
      toast("danger", "Could not save that preference");
    } finally { setSaving(false); }
  }

  const toggle = (event_type:string,email:boolean,in_app:boolean) => save({preferences:[{event_type,email,in_app}]});
  if (prefs.error) return <Button onClick={prefs.reload}>Retry loading preferences</Button>;
  if (!prefs.data) return <p role="status">Loading preferences…</p>;
  return (
    <fieldset style={{border:0,padding:0,minWidth:0}} disabled={saving || prefs.loading}>
      <legend>Optional communications</legend>
      <label><input type="checkbox" checked={prefs.data.marketing} onChange={e => void save({marketing:e.target.checked})} /> Email me Breakthrough Pulse product news and offers across my account</label>
      {prefs.data.workspace && <ul className="plain-list">
      {OPTIONAL_EVENTS.map((item) => (
        <li key={item.id}>
          <label>
            <input
              type="checkbox"
              checked={enabled(item.id, "email")}
              onChange={(event) => void toggle(item.id, event.target.checked, enabled(item.id, "in_app"))}
            />{" "}
            Email me about {item.label.toLowerCase()}
          </label>
          <label>
            <input
              type="checkbox"
              checked={enabled(item.id, "in_app")}
              onChange={(event) => void toggle(item.id, enabled(item.id, "email"), event.target.checked)}
            />{" "}
            Show {item.label.toLowerCase()} in the workspace
          </label>
        </li>
      ))}
    </ul>}
    </fieldset>
  );
}

function describeAgent(agent: string | undefined): string {
  if (!agent) return "Unknown device";
  const lower = agent.toLowerCase();
  const browser = lower.includes("firefox")
    ? "Firefox"
    : lower.includes("edg/")
      ? "Edge"
      : lower.includes("chrome")
        ? "Chrome"
        : lower.includes("safari")
          ? "Safari"
          : "Browser";
  const platform = lower.includes("iphone") || lower.includes("ipad")
    ? "iPhone"
    : lower.includes("android")
      ? "Android"
      : lower.includes("mac os")
        ? "macOS"
        : lower.includes("windows")
          ? "Windows"
          : lower.includes("linux")
            ? "Linux"
            : "Unknown device";
  return `${browser} on ${platform}`;
}
