import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ApiError,
  configureClient,
  getAuthSession,
  getConversations,
  getConversationsByIdMessages,
  getProjects,
  getWorkspaceNotifications,
  postAuthLogout,
  postAuthRequestLink,
  postAuthVerify,
  postConversationsByIdMessages,
  postConversationsByIdRead,
  type Conversation,
  type Message,
  type Notification,
  type ProjectSummary,
  type Session,
} from "@api";
import { Button, Card, Empty, Eyebrow, Field, Notice } from "@ui";

configureClient();

type View = "today" | "inbox";

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState<View>("today");

  useEffect(() => {
    let cancelled = false;
    getAuthSession()
      .then((s) => {
        if (!cancelled) setSession(s);
      })
      .catch(() => {
        if (!cancelled) setSession(null);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signOut = useCallback(async () => {
    await postAuthLogout().catch(() => undefined);
    setSession(null);
  }, []);

  if (checking) {
    return (
      <div className="signin">
        <p className="muted">Checking your session…</p>
      </div>
    );
  }

  if (!session) {
    return <SignIn onSignedIn={setSession} />;
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">B</span>
          Breakthrough Pulse
        </div>
        <nav className="nav" aria-label="Workspace">
          <button aria-current={view === "today" ? "page" : undefined} onClick={() => setView("today")}>
            Today
          </button>
          <button aria-current={view === "inbox" ? "page" : undefined} onClick={() => setView("inbox")}>
            Inbox
          </button>
        </nav>
        <div className="sidebar__foot">
          <p className="muted">{session.kind === "staff" ? "Studio" : "Client"}</p>
          <Button variant="quiet" onClick={signOut} style={{ marginTop: 8, width: "100%" }}>
            Sign out
          </Button>
        </div>
      </aside>

      <main className="main">{view === "today" ? <Today /> : <Inbox />}</main>
    </div>
  );
}

// ── Sign in ───────────────────────────────────────────────────────────

function SignIn({ onSignedIn }: { onSignedIn: (s: Session) => void }) {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [step, setStep] = useState<"email" | "token">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const requestLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postAuthRequestLink({ email, kind: "client" });
      setStep("token");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send the link.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postAuthVerify({ token: token.trim(), kind: "client" });
      onSignedIn(await getAuthSession());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That link did not work.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="signin">
      <Card as="div" className="signin__card">
        <Eyebrow>Workspace</Eyebrow>
        <h1 className="page-title">Sign in to Breakthrough Pulse</h1>
        <p className="page-lede">
          We email a single-use link. It expires in fifteen minutes and cannot be used twice.
        </p>

        {step === "email" ? (
          <form className="stack" onSubmit={requestLink}>
            <Field label="Work email" hint="The address your studio knows you by.">
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </Field>
            {error ? <p className="error">{error}</p> : null}
            <Button type="submit" disabled={busy} arrow>
              {busy ? "Sending…" : "Email me a link"}
            </Button>
          </form>
        ) : (
          <form className="stack" onSubmit={verify}>
            <Notice>
              If that address can open a workspace, a link is on its way. Paste the token from the link
              below to continue.
            </Notice>
            <Field label="Token" hint="The part of the link after token=.">
              <input
                className="token-input"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="paste the token"
              />
            </Field>
            {error ? <p className="error">{error}</p> : null}
            <Button type="submit" disabled={busy} arrow>
              {busy ? "Verifying…" : "Open workspace"}
            </Button>
            <Button type="button" variant="quiet" onClick={() => setStep("email")}>
              Use a different address
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

// ── Today ─────────────────────────────────────────────────────────────

function Today() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProjects(), getWorkspaceNotifications()])
      .then(([p, n]) => {
        if (cancelled) return;
        setProjects(p.projects ?? []);
        setNotifications((n.notifications ?? []).filter((item) => !item.read));
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load your workspace.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openMilestones = projects.reduce(
    (sum, project) => sum + Math.max(0, (project.milestones_total ?? 0) - (project.milestones_done ?? 0)),
    0,
  );

  return (
    <>
      <header className="page-head">
        <div>
          <Eyebrow>Today</Eyebrow>
          <h1 className="page-title">Where your product stands</h1>
          <p className="page-lede">
            {projects.length === 0
              ? "Your workspace is ready. Nothing is estimated here."
              : `${projects.length} project${projects.length === 1 ? "" : "s"}, ${openMilestones} milestone${openMilestones === 1 ? "" : "s"} still open.`}
          </p>
        </div>
      </header>

      {error ? <Notice tone="warn">{error}</Notice> : null}

      {loading ? <Empty>Loading your workspace…</Empty> : null}

      {!loading && projects.length === 0 ? (
        <Card>
          <h2 className="section-title">No project is visible yet</h2>
          <p className="page-lede">
            When the studio starts work, the project appears here with its roadmap, updates and
            deliveries. Nothing is shown before it is real.
          </p>
        </Card>
      ) : null}

      {!loading && projects.length > 0 ? (
        <div className="today-grid">
          <section className="stack">
            <h2 className="section-title">Your projects</h2>
            {projects.map((project) => {
              const total = project.milestones_total ?? 0;
              const done = project.milestones_done ?? 0;
              const percent = total > 0 ? Math.round((done / total) * 100) : 0;

              return (
                <Card key={project.id} as="article">
                  <div className="row" style={{ paddingTop: 0 }}>
                    <div>
                      <p className="row__title">{project.name}</p>
                      <p className="row__meta">
                        {project.reference} · {project.stage}
                        {project.health && project.health !== "unknown" ? ` · ${project.health.replace("_", " ")}` : ""}
                      </p>
                    </div>
                    <span className="progress__label">
                      {done}/{total}
                    </span>
                  </div>

                  <div
                    className="progress"
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${project.name} milestones complete`}
                  >
                    <span style={{ width: `${percent}%` }} />
                  </div>

                  <p className="row__meta" style={{ marginTop: 10 }}>
                    {total === 0
                      ? "No milestones published yet."
                      : total - done === 0
                        ? "All milestones complete."
                        : `${total - done} still open.`}
                  </p>
                </Card>
              );
            })}
          </section>

          <aside className="stack">
            <h2 className="section-title">Needs you</h2>
            <Card>
              {notifications.length === 0 ? (
                <p className="muted">Nothing needs you right now.</p>
              ) : (
                notifications.slice(0, 6).map((item) => (
                  <div key={item.id} className="row">
                    <div>
                      <p className="row__title">{item.title}</p>
                      {item.body ? <p className="row__meta">{item.body}</p> : null}
                    </div>
                  </div>
                ))
              )}
            </Card>
          </aside>
        </div>
      ) : null}
    </>
  );
}

// ── Inbox ─────────────────────────────────────────────────────────────

function Inbox() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadConversations = useCallback(async () => {
    try {
      const result = await getConversations();
      setConversations(result.conversations ?? []);
      setSelected((current) => current ?? result.conversations?.[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your inbox.");
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      const page = await getConversationsByIdMessages(conversationId);
      setMessages(page.messages ?? []);
      await postConversationsByIdRead(conversationId).catch(() => undefined);
      await loadConversations();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this conversation.");
    }
  }, [loadConversations]);

  useEffect(() => {
    if (selected) void loadMessages(selected);
  }, [selected, loadMessages]);

  // A client-supplied operation id makes a retry safe: the server returns the
  // original message instead of creating a second one.
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected || !draft.trim()) return;

    setBusy(true);
    setError("");
    try {
      await postConversationsByIdMessages(selected, {
        body: draft.trim(),
        operation_id: crypto.randomUUID(),
      });
      setDraft("");
      await loadMessages(selected);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Your message was not sent.");
    } finally {
      setBusy(false);
    }
  };

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unread ?? 0), 0),
    [conversations],
  );

  return (
    <>
      <header className="page-head">
        <div>
          <Eyebrow>Inbox</Eyebrow>
          <h1 className="page-title">Conversations</h1>
          <p className="page-lede">
            {unreadTotal > 0 ? `${unreadTotal} unread across your threads.` : "Everything is read."}
          </p>
        </div>
      </header>

      {error ? <Notice tone="warn">{error}</Notice> : null}

      <div className="split">
        <div className="thread-list" role="list">
          {conversations.length === 0 ? (
            <Empty>No conversations yet. When the studio replies to a request, it appears here.</Empty>
          ) : (
            conversations.map((conversation) => (
              <button
                key={conversation.id}
                className="thread"
                aria-current={selected === conversation.id ? "true" : undefined}
                onClick={() => setSelected(conversation.id)}
              >
                <span className="row__title">{conversation.topic || "Project conversation"}</span>
                <span className="row__meta">
                  {conversation.status}
                  {conversation.unread ? ` · ${conversation.unread} unread` : ""}
                </span>
              </button>
            ))
          )}
        </div>

        <Card>
          {selected ? (
            <>
              <div className="thread-head">
                <h2>{conversations.find((c) => c.id === selected)?.topic || "Conversation"}</h2>
                <span className="muted">{messages.length} messages</span>
              </div>

              <div className="messages">
                {messages.length === 0 ? (
                  <Empty>Nothing here yet. Send the first message.</Empty>
                ) : (
                  messages
                    .slice()
                    .reverse()
                    .map((message) => (
                      <div
                        key={message.id}
                        className={`message${message.author_kind === "staff" ? "" : " message--mine"}`}
                      >
                        <span className="message__by">
                          {message.author_name || (message.author_kind === "staff" ? "Studio" : "You")}
                        </span>
                        <span>{message.body}</span>
                      </div>
                    ))
                )}
              </div>

              <form className="composer" onSubmit={send}>
                <Field label="Message">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a reply…"
                    maxLength={10000}
                  />
                </Field>
                <div>
                  <Button type="submit" disabled={busy || !draft.trim()} arrow>
                    {busy ? "Sending…" : "Send"}
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <Empty>Select a conversation.</Empty>
          )}
        </Card>
      </div>
    </>
  );
}
