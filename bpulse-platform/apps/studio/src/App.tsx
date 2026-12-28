import { useCallback, useEffect, useState } from "react";

import {
  ApiError,
  configureClient,
  getAdminDeliveries,
  getAdminOverview,
  getAuthSession,
  getEnquiries,
  postAdminInvitations,
  postAuthLogout,
  postAuthRequestLink,
  postAuthVerify,
  type Delivery,
  type Enquiry,
  type AdminOverview,
  type Session,
} from "@api";
import { Button, Card, Empty, Eyebrow, Field, Notice } from "@ui";

configureClient();

type View = "overview" | "enquiries" | "deliveries";

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState<View>("overview");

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

  if (checking) {
    return (
      <div className="signin">
        <p className="muted">Checking your session…</p>
      </div>
    );
  }

  if (!session || session.kind !== "staff") {
    return <StaffSignIn onSignedIn={setSession} />;
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">B</span>
          Breakthrough Pulse Studio
        </div>
        <nav className="nav" aria-label="Studio">
          <button aria-current={view === "overview" ? "page" : undefined} onClick={() => setView("overview")}>
            Overview
          </button>
          <button aria-current={view === "enquiries" ? "page" : undefined} onClick={() => setView("enquiries")}>
            Enquiries
          </button>
          <button aria-current={view === "deliveries" ? "page" : undefined} onClick={() => setView("deliveries")}>
            Deliveries
          </button>
        </nav>
        <div className="sidebar__foot">
          <Button
            variant="quiet"
            style={{ width: "100%" }}
            onClick={async () => {
              await postAuthLogout().catch(() => undefined);
              setSession(null);
            }}
          >
            Sign out
          </Button>
        </div>
      </aside>

      <main className="main">
        {view === "overview" ? <Overview /> : null}
        {view === "enquiries" ? <Enquiries /> : null}
        {view === "deliveries" ? <Deliveries /> : null}
      </main>
    </div>
  );
}

function StaffSignIn({ onSignedIn }: { onSignedIn: (s: Session) => void }) {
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
    <div className="signin">
      <Card as="div" className="signin__card">
        <Eyebrow>Studio</Eyebrow>
        <h1 className="page-title">Staff sign in</h1>
        <p className="page-lede">
          Only allowlisted work addresses can open the studio. Sessions last thirty minutes.
        </p>

        {step === "email" ? (
          <form className="stack" onSubmit={requestLink}>
            <Field label="Work email">
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@bpulse.dev"
              />
            </Field>
            {error ? <p className="error">{error}</p> : null}
            <Button type="submit" disabled={busy} arrow>
              {busy ? "Sending…" : "Send sign in link"}
            </Button>
          </form>
        ) : (
          <form className="stack" onSubmit={verify}>
            <Notice>
              If that address is allowlisted, a link is on its way. Paste the token to continue.
            </Notice>
            <Field label="Token">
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
              {busy ? "Verifying…" : "Verify and open studio"}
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

function Overview() {
  const [counters, setCounters] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAdminOverview()
      .then(setCounters)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load operations."));
  }, []);

  const tiles: Array<[keyof AdminOverview, string]> = [
    ["new_enquiries", "New enquiries"],
    ["pending_registrations", "Awaiting verification"],
    ["pending_invitations", "Pending invitations"],
    ["active_organizations", "Active organizations"],
    ["outbox_pending", "Outbox pending"],
    ["jobs_dead", "Dead jobs"],
  ];

  const actionable = counters
    ? (counters.new_enquiries ?? 0) +
      (counters.pending_invitations ?? 0) +
      (counters.outbox_pending ?? 0) +
      (counters.jobs_dead ?? 0) +
      (counters.delivery_failures ?? 0)
    : 0;

  return (
    <>
      <header className="page-head">
        <div>
          <Eyebrow>Operations</Eyebrow>
          <h1 className="page-title">What needs attention</h1>
          <p className="page-lede">
            Counts from the live system. A failed delivery is shown, never hidden.
          </p>
        </div>
      </header>

      {error ? <Notice tone="warn">{error}</Notice> : null}

      {!counters ? <Empty>Loading…</Empty> : null}

      {counters && actionable === 0 ? (
        <Notice tone="ok">
          Nothing needs attention. No new enquiries, no pending invitations, no queued email and
          no dead jobs.
        </Notice>
      ) : null}

      {counters ? (
        <div className="grid-3" style={{ marginTop: 18 }}>
          {tiles.map(([key, label]) => (
            <Card key={key}>
              <p className="stat__value">{counters[key] ?? 0}</p>
              <p className="stat__label">{label}</p>
            </Card>
          ))}
        </div>
      ) : null}
    </>
  );
}

function Enquiries() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [orgId, setOrgId] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"client" | "engineer" | "project_lead" | "support" | "admin">("client");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getEnquiries();
      setEnquiries(data.enquiries ?? []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load enquiries.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const invite = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await postAdminInvitations({
        organization_id: orgId,
        email: inviteEmail,
        role: inviteRole,
      });
      setMessage("Invitation queued. It is not access until it is accepted.");
      setInviteEmail("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send the invitation.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <Eyebrow>Intake</Eyebrow>
          <h1 className="page-title">Enquiries</h1>
          <p className="page-lede">
            A submitted enquiry is not an account. Consent creates a pending registration only.
          </p>
        </div>
      </header>

      {error ? <Notice tone="warn">{error}</Notice> : null}
      {message ? <Notice tone="ok">{message}</Notice> : null}

      <Card>
        {enquiries.length === 0 ? (
          <Empty>No enquiries yet.</Empty>
        ) : (
          enquiries.map((enquiry) => (
            <div key={enquiry.id} className="row">
              <div>
                <p className="row__title">
                  {enquiry.name} · {enquiry.reference}
                </p>
                <p className="row__meta">
                  {enquiry.company ?? "No company"} · consent {enquiry.workspace_consent ? "given" : "not given"}
                </p>
              </div>
              <span className="row__meta">{enquiry.status}</span>
            </div>
          ))
        )}
      </Card>

      <div style={{ marginTop: 22 }}>
        <Card>
          <h2 style={{ fontSize: 16, fontWeight: 650, marginBottom: 12 }}>Invite a client contact</h2>
          <form className="stack" onSubmit={invite}>
            <Field label="Organization id" hint="The internal organization the person joins.">
              <input
                required
                value={orgId}
                onChange={(e) => setOrgId(e.target.value)}
                placeholder="00000000-0000-0000-0000-000000000000"
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="client@company.com"
              />
            </Field>
            <Field label="Role">
              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as typeof inviteRole)
                }
              >
                <option value="client">Client</option>
                <option value="engineer">Engineer</option>
                <option value="project_lead">Project lead</option>
                <option value="support">Support</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <div>
              <Button type="submit" disabled={busy} arrow>
                {busy ? "Sending…" : "Send invitation"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}

function Deliveries() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getAdminDeliveries()
      .then((data) => setDeliveries(data.deliveries ?? []))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load deliveries."));
  }, []);

  return (
    <>
      <header className="page-head">
        <div>
          <Eyebrow>Email</Eyebrow>
          <h1 className="page-title">Delivery ledger</h1>
          <p className="page-lede">
            Accepted is not delivered. A failure is recorded against the message and retried.
          </p>
        </div>
      </header>

      {error ? <Notice tone="warn">{error}</Notice> : null}

      <Card>
        {deliveries.length === 0 ? (
          <Empty>Nothing has been sent yet.</Empty>
        ) : (
          deliveries.map((delivery) => (
            <div key={delivery.id} className="row">
              <div>
                <p className="row__title">{delivery.recipient}</p>
                <p className="row__meta">
                  {delivery.template} · {delivery.attempts} attempt{delivery.attempts === 1 ? "" : "s"}
                  {delivery.last_error ? ` · ${delivery.last_error}` : ""}
                </p>
              </div>
              <span className="row__meta">{delivery.status}</span>
            </div>
          ))
        )}
      </Card>
    </>
  );
}
