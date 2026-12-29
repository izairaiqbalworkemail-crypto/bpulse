import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ApiError,
  configureClient,
  getAdminOrganizations,
  fetchDevMail,
  getAuthSession,
  subscribeWorkspace,
  tokenFromMail,
  postAuthLogout,
  postAuthRequestLink,
  postAuthVerify,
  type Organization,
  type Session,
} from "@api";
import {
  AppShell,
  CommandPalette,
  Button,
  Card,
  Eyebrow,
  Field,
  Icon,
  Input,
  Notice,
  ToastProvider,
  useToast,
  type NavItem,
} from "@ui";

import { Clients } from "./views/Clients";
import { Delivery } from "./views/Delivery";
import { KnowledgeStudio } from "./views/KnowledgeStudio";
import { Overview } from "./views/Overview";
import { Projects } from "./views/Projects";
import { StudioInbox } from "./views/Inbox";
import { Operations } from "./views/Operations";
import "./app.css";

configureClient();

export type View = "overview" | "inbox" | "clients" | "projects" | "delivery" | "knowledge" | "operations";

const NAV: NavItem[] = [
  { key: "overview", label: "Overview", icon: "overview" },
  { key: "inbox", label: "Inbox", icon: "inbox" },
  { key: "clients", label: "Clients", icon: "clients", group: "Work" },
  { key: "projects", label: "Projects", icon: "projects", group: "Work" },
  { key: "delivery", label: "Delivery", icon: "delivery", group: "Studio" },
  { key: "knowledge", label: "Knowledge", icon: "knowledge", group: "Studio" },
  { key: "operations", label: "Operations", icon: "operations", group: "Studio" },
];

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState<View>("overview");
  const [visited, setVisited] = useState<View[]>(["overview"]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [orgId, setOrgId] = useState("");
  // A deep link into one project, set by the Delivery queue.
  const [openProjectId, setOpenProjectId] = useState<string | null>(null);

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

  useEffect(() => {
    if (!session) return;
    getAdminOrganizations()
      .then((page) => {
        const list = page.organizations ?? [];
        setOrganizations(list);
        setOrgId((current) => {
          if (current) return current;
          const busiest = [...list].sort(
            (left, right) => (right.projects ?? 0) - (left.projects ?? 0),
          )[0];
          return busiest?.id ?? "";
        });
      })
      .catch(() => setOrganizations([]));
  }, [session]);

  useEffect(() => {
    if (!session) return;
    return subscribeWorkspace(() => undefined, { studio: true, org: orgId || undefined });
  }, [session, orgId]);

  const navigate = useCallback((key: string) => {
    const next = key as View;
    setView(next);
    setVisited((current) => (current.includes(next) ? current : [...current, next]));
  }, []);

  const organization = useMemo(
    () => organizations.find((entry) => entry.id === orgId) ?? null,
    [organizations, orgId],
  );

  if (checking) {
    return (
      <div className="boot">
        <span className="boot__mark" aria-hidden="true" />
        <p className="muted">Opening the studio…</p>
      </div>
    );
  }

  if (!session || session.kind !== "staff") {
    return <StaffSignIn onSignedIn={setSession} />;
  }

  const commands = NAV.map((item) => ({
    id: item.key,
    label: item.label,
    icon: item.icon,
    group: "Go to",
    onSelect: () => navigate(item.key),
  }));

  return (
    <ToastProvider>
      <CommandPalette commands={commands} />
      <AppShell
        brand="Breakthrough Pulse"
        brandCaption="Studio"
        nav={NAV}
        active={view}
        onNavigate={navigate}
        account={{
          name: session.name || "Studio",
          meta: session.email || "Staff session",
          initials: initialsOf(session.name || session.email || "?"),
          items: [
            { kind: "item", label: "Sign out", tone: "danger", onSelect: () => void doSignOut(setSession) },
          ],
        }}
        railHeader={
          <OrgSwitcher
            organizations={organizations}
            value={orgId}
            onChange={setOrgId}
            label={organization?.name}
          />
        }
        topbar={
          <OrgSwitcher
            organizations={organizations}
            value={orgId}
            onChange={setOrgId}
            label={organization?.name}
            compact
          />
        }
      >
        {organizations.length === 0 ? (
          <Notice tone="warn" className="page-notice">
            No organization is available to this staff account. Access is granted per organization.
          </Notice>
        ) : null}

        <div hidden={view !== "overview"}>
          {visited.includes("overview") ? <Overview orgId={orgId} onNavigate={navigate} /> : null}
        </div>
        <div hidden={view !== "inbox"}>
          {visited.includes("inbox") ? <StudioInbox orgId={orgId} /> : null}
        </div>
        <div hidden={view !== "clients"}>
          {visited.includes("clients") ? <Clients orgId={orgId} /> : null}
        </div>
        <div hidden={view !== "projects"}>
          {visited.includes("projects") ? (
            <Projects
              orgId={orgId}
              openId={openProjectId}
              onOpenConsumed={() => setOpenProjectId(null)}
            />
          ) : null}
        </div>
        <div hidden={view !== "delivery"}>
          {visited.includes("delivery") ? (
            <Delivery
              orgId={orgId}
              onOpenProject={(projectId) => {
                setOpenProjectId(projectId);
                navigate("projects");
              }}
            />
          ) : null}
        </div>
        <div hidden={view !== "knowledge"}>
          {visited.includes("knowledge") ? <KnowledgeStudio orgId={orgId} /> : null}
        </div>
        <div hidden={view !== "operations"}>
          {visited.includes("operations") ? <Operations orgId={orgId} /> : null}
        </div>
      </AppShell>
    </ToastProvider>
  );
}

async function doSignOut(setSession: (value: Session | null) => void) {
  await postAuthLogout().catch(() => undefined);
  setSession(null);
}

function initialsOf(value: string): string {
  const parts = value.trim().split(/[\s@.]+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const second = parts.length > 1 ? (parts[1]?.[0] ?? "") : "";
  return (first + second).toUpperCase();
}

function OrgSwitcher({
  organizations,
  value,
  onChange,
  compact,
}: {
  organizations: Organization[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  compact?: boolean;
}) {
  if (organizations.length === 0) return null;

  return (
    <span className={compact ? "org-switcher org-switcher--compact" : "org-switcher"}>
      <Icon name="clients" size={14} />
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Organization"
      >
        {organizations.map((organization) => (
          <option key={organization.id} value={organization.id}>
            {organization.name}
          </option>
        ))}
      </select>
      <span className="org-switcher__caret" aria-hidden="true">
        <Icon name="chevronDown" size={12} />
      </span>
    </span>
  );
}

// ── Sign in ───────────────────────────────────────────────────────────

function StaffSignIn({ onSignedIn }: { onSignedIn: (session: Session) => void }) {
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
      await postAuthRequestLink({ email, kind: "staff" });
      setStep("token");
      toast("neutral", "Link requested", "If that address is allowlisted, a link is on its way.");
      for (let attempt = 0; attempt < 8; attempt += 1) {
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
      await postAuthVerify({ token: token.trim(), kind: "staff" });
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
        <span>Breakthrough Pulse Studio</span>
      </div>

      <Card as="div" className="auth__card">
        <Eyebrow>Staff</Eyebrow>
        <h1 className="auth__title">Studio sign in</h1>
        <p className="auth__lede">
          Only allowlisted work addresses can open the studio. Sessions last thirty minutes.
        </p>

        {step === "email" ? (
          <form className="stack" onSubmit={requestLink}>
            <Field label="Work email">
              <Input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@bpulse.dev"
              />
            </Field>
            {error ? <Notice tone="warn">{error}</Notice> : null}
            <Button type="submit" loading={busy} arrow block>
              Send sign in link
            </Button>
          </form>
        ) : (
          <form className="stack" onSubmit={verify}>
            <Notice tone="info">
              If that address is allowlisted, a link is on its way. Paste the token to continue.
            </Notice>
            <Field label="Token">
              <Input
                className="mono"
                required
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="paste the token"
              />
            </Field>
            {error ? <Notice tone="warn">{error}</Notice> : null}
            <Button type="submit" loading={busy} arrow block>
              Verify and open studio
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setStep("email")}>
              Use a different address
            </Button>
          </form>
        )}
      </Card>

      <p className="auth__foot">
        A staff session can read every organization, but only inside the organization it names. The
        service rechecks the grant on every request.
      </p>
    </div>
  );
}
