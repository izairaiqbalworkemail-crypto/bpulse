import { useState } from "react";

import {
  ApiError,
  getAdminOverview,
  getEnquiries,
  postAdminInvitations,
  type Enquiry,
} from "@api";
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  Icon,
  Input,
  PageHeader,
  SearchInput,
  SectionHeader,
  Select,
  Skeleton,
  absoluteTime,
  humanize,
  relativeTime,
  toneForStatus,
  useAsync,
  useToast,
} from "@ui";

export function Operations({ orgId }: { orgId: string }) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);

  const enquiries = useAsync<Enquiry[]>(async () => {
    const page = await getEnquiries();
    return page.enquiries ?? [];
  }, []);

  const counters = useAsync(async () => getAdminOverview(), []);

  const visible = (enquiries.data ?? []).filter((enquiry) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      (enquiry.name ?? "").toLowerCase().includes(term) ||
      enquiry.reference.toLowerCase().includes(term) ||
      (enquiry.company ?? "").toLowerCase().includes(term) ||
      enquiry.status.toLowerCase().includes(term)
    );
  });

  const pipeline = ["received", "triaged", "assessing", "proposal", "won"] as const;

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Intake and access"
        description="A submitted enquiry is not an account. Consent creates a pending registration only."
        actions={
          <>
            <Button variant="secondary" onClick={() => void enquiries.reload()}>
              Refresh
            </Button>
            <Button variant="primary" onClick={() => setInviteOpen(true)} arrow>
              Invite
            </Button>
          </>
        }
      />

      <div className="metrics metrics--four">
        <div className="metric">
          <span className="metric__value tabular">{enquiries.data?.length ?? 0}</span>
          <span className="metric__label">Enquiries total</span>
        </div>
        <div className="metric">
          <span className="metric__value tabular">{counters.data?.pending_registrations ?? 0}</span>
          <span className="metric__label">Awaiting verification</span>
        </div>
        <div className="metric">
          <span className="metric__value tabular">{counters.data?.pending_invitations ?? 0}</span>
          <span className="metric__label">Pending invitations</span>
        </div>
        <div className="metric">
          <span className="metric__value tabular">{counters.data?.active_organizations ?? 0}</span>
          <span className="metric__label">Active organizations</span>
        </div>
      </div>

      <section style={{ marginTop: "var(--s-7)" }}>
        <SectionHeader
          title="Enquiries"
          description="Every enquiry in the platform, newest first."
          action={
            <SearchInput
              label="Search enquiries"
              placeholder="Search enquiries"
              value={query}
              onChange={setQuery}
              className="inline-search"
            />
          }
        />
        <Card padded={false}>
          {enquiries.loading ? (
            <div className="stack stack--sm" style={{ padding: 20 }}>
              <Skeleton lines={2} />
              <Skeleton lines={2} />
            </div>
          ) : visible.length === 0 ? (
            <EmptyState
              icon={<Icon name="inbox" size={18} />}
              title={query ? "No enquiry matches" : "No enquiries yet"}
              body={query ? "Try a different search." : "An enquiry appears here the moment it is submitted."}
            />
          ) : (
            <div className="table-wrap" tabIndex={0} aria-label="Operations table">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Contact</th>
                    <th scope="col">Company</th>
                    <th scope="col">Consent</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="table__end">
                      Received
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((enquiry) => (
                    <tr key={enquiry.id}>
                      <td>
                        <span className="table__primary">{enquiry.name}</span>
                        <span className="table__secondary mono">{enquiry.reference}</span>
                      </td>
                      <td>{enquiry.company ?? <span className="muted">Not given</span>}</td>
                      <td>
                        <Badge tone={enquiry.workspace_consent ? "green" : "neutral"}>
                          {enquiry.workspace_consent ? "Given" : "Not given"}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={toneForStatus(enquiry.status)}>{humanize(enquiry.status)}</Badge>
                      </td>
                      <td className="table__end">
                        <span title={absoluteTime(enquiry.created_at)}>{relativeTime(enquiry.created_at)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section style={{ marginTop: "var(--s-7)" }}>
        <SectionHeader title="Pipeline" description="Where enquiries currently sit." />
        <Card>
          <div className="pipeline">
            {pipeline.map((stage) => {
              const count = (enquiries.data ?? []).filter((enquiry) => enquiry.status === stage).length;
              return (
                <div key={stage} className="pipeline__stage">
                  <p className="pipeline__count tabular">{count}</p>
                  <p className="pipeline__label">{humanize(stage)}</p>
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      <InviteDialog
        open={inviteOpen}
        orgId={orgId}
        onDismiss={() => setInviteOpen(false)}
        onDone={() => {
          setInviteOpen(false);
          void counters.reload();
          toast("success", "Invitation queued", "It is not access until it is accepted.");
        }}
      />
    </>
  );
}

function InviteDialog({
  open,
  orgId,
  onDismiss,
  onDone,
}: {
  open: boolean;
  orgId: string;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"client" | "engineer" | "project_lead" | "support" | "admin">("client");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!orgId) {
      setError("Choose an organization first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await postAdminInvitations({ organization_id: orgId, email, role });
      setEmail("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send the invitation.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Invite a contact"
      description="An invitation is queued, not access. It becomes access only when it is accepted."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="invite-ops" loading={busy} disabled={!email.trim() || !orgId}>
            Send invitation
          </Button>
        </>
      }
    >
      <form id="invite-ops" className="stack" onSubmit={submit}>
        <Field label="Email">
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="person@company.com"
          />
        </Field>
        <Field label="Role">
          <Select value={role} onChange={(event) => setRole(event.target.value as typeof role)}>
            <option value="client">Client</option>
            <option value="engineer">Engineer</option>
            <option value="project_lead">Project lead</option>
            <option value="support">Support</option>
            <option value="admin">Admin</option>
          </Select>
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}
