import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ApiError,
  configureClient,
  getAuthSession,
  getConversations,
  getConversationsByIdMessages,
  getWorkspaceOverview,
  postAuthLogout,
  postAuthRequestLink,
  postAuthVerify,
  postConversationsByIdMessages,
  postConversationsByIdRead,
  type Conversation,
  type Message,
  type Overview,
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
        <div style={{ marginTop: "auto" }}>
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
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getWorkspaceOverview()
      .then(setOverview)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load your workspace."));
  }, []);

  return (
    <>
      <header className="page-head">
        <div>
          <Eyebrow>Today</Eyebrow>
          <h1 className="page-title">Where your product stands</h1>
          <p className="page-lede">
            Progress, what changed and what needs you. Nothing here is estimated.
          </p>
        </div>
      </header>

      {error ? <Notice tone="warn">{error}</Notice> : null}

      {!overview ? (
        <Empty>Loading your workspace…</Empty>
      ) : (
        <div className="grid-3">
          <Card>
            <p className="stat__value">{overview.projects}</p>
            <p className="stat__label">Projects you can see</p>
          </Card>
          <Card>
            <p className="stat__value">{overview.unread}</p>
            <p className="stat__label">Unread notifications</p>
          </Card>
          <Card>
            <p className="stat__value">{overview.milestones}</p>
            <p className="stat__label">Open milestones</p>
          </Card>
        </div>
      )}

      {overview && overview.projects === 0 ? (
        <Card>
          <h2 style={{ fontSize: 16, fontWeight: 650 }}>No project is visible yet</h2>
          <p className="page-lede">
            Your workspace is ready. When the studio starts work, the project appears here with its
            roadmap, updates and deliveries.
          </p>
        </Card>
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
