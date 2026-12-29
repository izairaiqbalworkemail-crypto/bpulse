import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ApiError,
  configureClient,
  fetchDevMail,
  getAuthSession,
  subscribeWorkspace,
  tokenFromMail,
  getProjects,
  getWorkspaceOverview,
  postWorkspaceVisit,
  postAuthLogout,
  postAuthRequestLink,
  postAuthVerify,
  postInvitationsAccept,
  type Overview,
  type ProjectSummary,
  type Session,
} from "@api";
import {
  AppShell,
  Button,
  CommandPalette,
  Card,
  Eyebrow,
  Field,
  Notice,
  ToastProvider,
  useToast,
  type NavItem,
} from "@ui";

import { PublicEnquiry } from "./views/Brief";
import { Account } from "./views/Account";
import { Inbox } from "./views/Inbox";
import { Knowledge } from "./views/Knowledge";
import { Projects } from "./views/Projects";
import { Today } from "./views/Today";
import "./app.css";

configureClient();

export type View = "today" | "inbox" | "projects" | "knowledge" | "account";

const NAV: NavItem[] = [
  { key: "today", label: "Today", icon: "today" },
  { key: "inbox", label: "Inbox", icon: "inbox" },
  { key: "projects", label: "Projects", icon: "projects", group: "Workspace" },
  { key: "knowledge", label: "Knowledge", icon: "knowledge" },
  { key: "account", label: "Account", icon: "account", group: "Account" },
];

// Keep the one-time credential in memory until the recipient chooses to
// continue. Opening a mail link must never spend an invitation automatically.
const linkPath = window.location.pathname;
const staffLink = linkPath === "/verify" && new URLSearchParams(window.location.search).get("kind") === "staff";
const linkToken = ["/accept", "/verify"].includes(linkPath)
  ? new URLSearchParams(window.location.search).get("token") : null;
if (linkToken) window.history.replaceState(null, "", linkPath);

function EmailLink({ token }: { token: string }) {
  const invitation = linkPath === "/accept";
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  async function confirm() {
    setBusy(true);
    try {
      if (invitation) await postInvitationsAccept({ token });
      else await postAuthVerify({ token, kind: staffLink ? "staff" : "client" });
      window.location.replace(staffLink ? "/studio/" : "/");
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : "Could not verify your email. Try again.");
      setBusy(false);
    }
  }
  return <main className="auth">
    <Card className="auth__card">
      <Eyebrow>Breakthrough Pulse</Eyebrow>
      <h1 className="auth__title">{invitation ? "Join your workspace" : "Verify your email"}</h1>
      <p className="auth__lede">{invitation
        ? "Accepting verifies the email that received this invitation and signs you in to the invited workspace."
        : "Continue to verify this email address and open your workspace."}</p>
      {failure && <p role="alert">{failure}</p>}
      <Button block loading={busy} onClick={confirm}>{invitation ? "Accept invitation and verify email" : "Verify and sign in"}</Button>
      <Button variant="ghost" block onClick={() => window.location.replace("/")}>Cancel</Button>
    </Card>
  </main>;
}

export function App() {
  if (linkPath === "/enquire") return <PublicEnquiry />;
  return linkToken ? <EmailLink token={linkToken} /> : <Workspace />;
}

function Workspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState<View>("today");
  const [visited, setVisited] = useState<View[]>(["today"]);
  // A deep link into one project: set by Today's review spotlight, consumed
  // by the Projects view, then cleared.
  const [openProjectId, setOpenProjectId] = useState<string | null>(null);

  const [overview, setOverview] = useState<Overview | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getAuthSession()
      .then((value) => {
        if (!cancelled) setSession(value);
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

  const workspaceRequest = useRef(0);
  const loadWorkspace = useCallback(() => {
    const request = ++workspaceRequest.current;
    Promise.all([getWorkspaceOverview(), getProjects()])
      .then(([nextOverview, nextProjects]) => {
        if (workspaceRequest.current !== request) return;
        setOverview(nextOverview);
        setProjects(nextProjects.projects ?? []);
        setDataError("");

      })
      .catch((error: unknown) => {
        if (workspaceRequest.current !== request) return;
        setDataError(error instanceof ApiError ? error.message : "Could not load your workspace.");
      });
  }, []);

  useEffect(() => {
    if (session) {
      loadWorkspace();
      void postWorkspaceVisit().catch(() => undefined);
    }
    return () => { workspaceRequest.current++; };
  }, [session, loadWorkspace]);

  useEffect(() => {
    if (!session?.organization) return;
    return subscribeWorkspace((event) => {
      if (event.type === "session.revoked") {
        setSession(null);
        setOverview(null);
        setProjects([]);
        return;
      }
      if (event.type === "membership.revoked") {
        workspaceRequest.current++;
        setVisited(["today"]);
        setView("today");
        setOpenProjectId(null);
        setOpenConversationId(null);
        setFocusDocumentId(null);
        setFocusVersionId(null);
        setFocusDeliverableId(null);
        setOverview(null);
        setProjects([]);
        void getAuthSession()
          .then((next) => {
            setSession(next);

          })
          .catch(() => {
            setSession(null);
          });
        return;
      }
      loadWorkspace();
    });
  }, [session, loadWorkspace]);

  const navigate = useCallback((key: string) => {
    const next = key as View;
    setView(next);
    setVisited((current) => (current.includes(next) ? current : [...current, next]));
  }, []);

  const [focusDeliverableId, setFocusDeliverableId] = useState<string | null>(null);
  const [focusVersionId, setFocusVersionId] = useState<string | null>(null);
  const [focusDocumentId, setFocusDocumentId] = useState<string | null>(null);
  const [openConversationId, setOpenConversationId] = useState<string | null>(null);

  const openProject = useCallback(
    (projectId: string, deliverableId?: string, documentId?: string, versionId?: string) => {
      setOpenProjectId(projectId);
      setFocusDeliverableId(deliverableId ?? null);
      setFocusVersionId(versionId ?? null);
      setFocusDocumentId(documentId ?? null);
      navigate("projects");
    },
    [navigate],
  );

  const openHref = useCallback(
    (href: string | undefined) => {
      if (!href) return;
      const projectId = href.match(/\/projects\/([0-9a-f-]+)/i)?.[1];
      const deliverableId = href.match(/[?&]deliverable=([0-9a-f-]+)/i)?.[1];
      const versionId = href.match(/[?&]version=([0-9a-f-]+)/i)?.[1];
      const documentId = href.match(/[?&]document=([0-9a-f-]+)/i)?.[1];
      const conversationId = href.match(/\/inbox\/([0-9a-f-]+)/i)?.[1];
      if (projectId) openProject(projectId, deliverableId, documentId, versionId);
      else if (conversationId) {
        setOpenConversationId(conversationId);
        navigate("inbox");
      } else if (href.includes("/inbox")) navigate("inbox");
      else if (href.includes("/account")) navigate("account");
      else if (href.includes("/knowledge")) navigate("knowledge");
    },
    [navigate, openProject],
  );

  // Mail links carry only record IDs. The destination still reads through
  // the current session and the authorized project or conversation APIs.
  useEffect(() => {
    if (!session || !/^\/(projects|inbox)\/[a-f0-9-]{36}\/?$/i.test(window.location.pathname)) return;
    const href = window.location.pathname + window.location.search;
    window.history.replaceState(null, "", "/");
    openHref(href);
  }, [session, openHref]);

  const signOut = useCallback(async () => {
    await postAuthLogout().catch(() => undefined);
    setSession(null);
    setOverview(null);
    setProjects([]);
  }, []);

  if (checking) {
    return (
      <div className="boot">
        <span className="boot__mark" aria-hidden="true" />
        <p className="muted">Opening your workspace…</p>
      </div>
    );
  }

  if (!session) {
    return <SignIn onSignedIn={setSession} />;
  }

  const unread = overview?.unread_conversations ?? 0;

  const commands = [
    ...NAV.map((item) => ({
      id: item.key,
      label: item.label,
      icon: item.icon,
      group: "Go to",
      onSelect: () => navigate(item.key),
    })),
    ...projects.map((project) => ({
      id: project.id,
      label: project.name,
      hint: project.reference,
      icon: "projects" as const,
      group: "Projects",
      onSelect: () => openProject(project.id),
    })),
  ];

  return (
    <ToastProvider>
      <CommandPalette commands={commands} />
      <AppShell
        brand="Breakthrough Pulse"
        brandCaption="Client workspace"
        nav={NAV.map((item) => (item.key === "inbox" && unread > 0 ? { ...item, badge: unread } : item))}
        active={view}
        onNavigate={navigate}
        account={{
          name: session.name || "Your account",
          meta: session.email || "Signed in",
          initials: initialsOf(session.name || session.email || "?"),
          items: [
            { kind: "item", label: "Account and sessions", onSelect: () => navigate("account") },
            { kind: "separator" },
            { kind: "item", label: "Sign out", tone: "danger", onSelect: () => void signOut() },
          ],
        }}
      >
        {dataError ? (
          <Notice tone="warn" className="page-notice">
            {dataError}
          </Notice>
        ) : null}

        {/* Every visited view stays mounted, so switching sections keeps its
            scroll position and its loaded data. */}
        <div hidden={view !== "today"}>
          {visited.includes("today") ? (
            <Today
              overview={overview}
              projects={projects}
              onNavigate={navigate}
              onOpenProject={openProject}
              onOpenHref={openHref}
              onReload={loadWorkspace}
            />
          ) : null}
        </div>
        <div hidden={view !== "inbox"}>
          {visited.includes("inbox") ? <Inbox openId={openConversationId} /> : null}
        </div>
        <div hidden={view !== "projects"}>
          {visited.includes("projects") ? (
            <Projects
              onOpenHref={openHref}
              projects={projects}
              onReload={loadWorkspace}
              openId={openProjectId}
              focusDeliverableId={focusDeliverableId}
              focusVersionId={focusVersionId}
              focusDocumentId={focusDocumentId}
              onOpenConsumed={() => setOpenProjectId(null)}
            />
          ) : null}
        </div>
        <div hidden={view !== "knowledge"}>
          {visited.includes("knowledge") ? <Knowledge /> : null}
        </div>
        <div hidden={view !== "account"}>
          {visited.includes("account") ? (
            <Account session={session} onSignOut={signOut} onOpenHref={openHref} />
          ) : null}
        </div>
      </AppShell>
    </ToastProvider>
  );
}

function initialsOf(value: string): string {
  const parts = value.trim().split(/[\s@.]+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const second = parts.length > 1 ? (parts[1]?.[0] ?? "") : "";
  return (first + second).toUpperCase();
}

// ── Sign in ───────────────────────────────────────────────────────────

function SignIn({ onSignedIn }: { onSignedIn: (session: Session) => void }) {
  const toast = useToast();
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
      toast("neutral", "Link requested", "If that address can open a workspace, a link is on its way.");
      if (import.meta.env.DEV) for (let attempt = 0; attempt < 8; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 400));
        const caught = await fetchDevMail(email).catch(() => ({ messages: [] }));
        const tokenFromCatcher = tokenFromMail(caught.messages[0]?.text);
        if (tokenFromCatcher) {
          setToken(tokenFromCatcher);
          break;
        }
      }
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
    <div className="auth">
      <div className="auth__brand">
        <span className="rail__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 17V7l8 10V7l8 10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span>Breakthrough Pulse</span>
      </div>

      <Card as="div" className="auth__card">
        <Eyebrow>Client workspace</Eyebrow>
        <h1 className="auth__title">Sign in</h1>
        <p className="auth__lede">
          We email a single-use link. It expires in fifteen minutes and cannot be used twice.
        </p>

        {step === "email" ? (
          <form className="stack" onSubmit={requestLink}>
            <Field label="Work email" hint="The address your studio knows you by.">
              <input
                className="input"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
              />
            </Field>
            {error ? <Notice tone="warn">{error}</Notice> : null}
            <Button type="submit" loading={busy} arrow block>
              Email me a link
            </Button>
          </form>
        ) : (
          <form className="stack" onSubmit={verify}>
            <Notice tone="info">
              If that address can open a workspace, a link is on its way. Paste the token from that
              link to continue.
            </Notice>
            <Field label="Token" hint="The part of the link after token=.">
              <input
                className="input mono"
                required
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="paste the token"
              />
            </Field>
            {error ? <Notice tone="warn">{error}</Notice> : null}
            <Button type="submit" loading={busy} arrow block>
              Open workspace
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setStep("email")}>
              Use a different address
            </Button>
          </form>
        )}
      </Card>

      <a href="/enquire">Start a project enquiry</a>
      <p className="auth__foot">
        Access to a project needs an account, membership of the organization, and participation on
        the project. All three are checked.
      </p>
    </div>
  );
}
