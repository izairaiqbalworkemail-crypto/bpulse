import { useState } from "react";

import {
  ApiError,
  getAdminClients,
  getAdminInvitations, postAdminInvitationsByIdCancel, type PendingInvitation,
  postAdminClients,
  postAdminInvitations,
  type ClientContact,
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
  Select,
  Skeleton,
  absoluteTime,
  relativeTime,
  useAsync,
  useToast,
} from "@ui";

export function Clients({ orgId,canManage,canInvite }: { orgId: string;canManage:boolean;canInvite:boolean }) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const clients = useAsync<ClientContact[]>(
    async () => {
      const page = await getAdminClients({ query: orgId ? { org: orgId } : {} });
      return page.clients ?? [];
    },
    [orgId],
  );

  const [cancel,setCancel] = useState<PendingInvitation>();
  const [canceling,setCanceling] = useState(false);
  const invitations = useAsync(async () => {
    if(!orgId || !canInvite) return [];
    return (await getAdminInvitations({query:{org:orgId}})).invitations;
  },[orgId,canInvite]);
  async function cancelInvitation(){
    if(!cancel || canceling) return;
    setCanceling(true);
    try{
      await postAdminInvitationsByIdCancel(cancel.id,{query:{org:orgId}});
      toast("success","Invitation canceled");
      setCancel(undefined);
    }catch(err){
      toast("danger","Could not cancel invitation",err instanceof Error?err.message:undefined)
    }finally{
      setCanceling(false);
      void invitations.reload();
    }
  }

  const visible = (clients.data ?? []).filter((client) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      client.name.toLowerCase().includes(term) ||
      client.email.toLowerCase().includes(term) ||
      (client.title ?? "").toLowerCase().includes(term)
    );
  });

  return (
    <>
      <PageHeader
        eyebrow="Clients"
        title="Client contacts"
        description="A contact record is not an account and grants no access. Invitations are separate."
        actions={canManage && (
          <>
            <Button variant="secondary" onClick={() => setAddOpen(true)}>
              <Icon name="plus" size={14} />
              Add contact
            </Button>
            {canInvite && <Button variant="primary" onClick={() => setInviteOpen(true)} arrow>
              Invite
            </Button>}
          </>)
        }
      />

      <div className="clients-bar">
        <SearchInput
          label="Search clients"
          placeholder="Search name, email or title"
          value={query}
          onChange={setQuery}
          className="clients-bar__search"
        />
        <Badge tone="neutral">{visible.length} contact{visible.length === 1 ? "" : "s"}</Badge>
        {canInvite && <Button variant="ghost" size="sm" onClick={()=>void invitations.reload()}>Refresh invitations</Button>}
      </div>
      {canInvite && invitations.error && <p role="alert">{invitations.error}</p>}
      {canInvite && !!invitations.data?.length && <Card>
        <details>
          <summary>Pending invitations ({invitations.data.length}{invitations.data.length===100?"+":""})</summary>
          <ul className="notice-list">{invitations.data.map(item=><li key={item.id} className="notice-list__item">
            <div className="notice-list__text" style={{overflowWrap:"anywhere"}}>
              <strong>{item.email}</strong>
              <div className="muted">{item.role} · Expires {absoluteTime(item.expires_at)}</div>
              <Button variant="ghost" size="sm" onClick={()=>setCancel(item)}>Cancel invitation</Button>
            </div>
          </li>)}</ul>
        </details>
      </Card>}
      {cancel && <Dialog open title="Cancel invitation?" onDismiss={()=>{if(!canceling)setCancel(undefined)}}>
        <div className="stack"><p style={{overflowWrap:"anywhere"}}>{cancel.email} will no longer be able to accept this link or its pending project assignments.</p>
        <div className="cluster"><Button variant="secondary" disabled={canceling} onClick={()=>setCancel(undefined)}>Keep invitation</Button>
        <Button loading={canceling} onClick={()=>void cancelInvitation()}>Cancel invitation</Button></div></div>
      </Dialog>}

      <Card padded={false}>
        {clients.loading ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={2} />
            <Skeleton lines={2} />
            <Skeleton lines={2} />
          </div>
        ) : clients.error ? (
          <EmptyState
            icon={<Icon name="alert" size={18} />}
            title="Could not load clients"
            body={clients.error}
            action={
              <Button variant="secondary" size="sm" onClick={() => void clients.reload()}>
                Try again
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Icon name="clients" size={18} />}
            title={query ? "No contact matches" : "No client contacts yet"}
            body={
              query
                ? "Try a different search."
                : "Record the people you work with. It does not create an account."
            }
            action={
              !query && canManage ? (
                <Button variant="secondary" size="sm" onClick={() => setAddOpen(true)}>
                  Add the first contact
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap" tabIndex={0} aria-label="Clients">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Title</th>
                  <th scope="col" className="table__end">
                    Added
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <span className="table__primary">{client.name}</span>
                    </td>
                    <td className="mono">{client.email}</td>
                    <td>{client.title || <span className="muted">Not recorded</span>}</td>
                    <td className="table__end">
                      <span title={absoluteTime(client.created_at)}>{relativeTime(client.created_at)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AddContactDialog
        open={addOpen}
        orgId={orgId}
        onDismiss={() => setAddOpen(false)}
        onDone={(name) => {
          setAddOpen(false);
          void clients.reload();
          toast("success", "Contact saved", `${name} is recorded. This is not an account.`);
        }}
      />

      <InviteDialog
        open={inviteOpen}
        orgId={orgId}
        onDismiss={() => setInviteOpen(false)}
        onDone={() => {
          setInviteOpen(false);
          void invitations.reload();
          toast("success", "Invitation sent", "It is not access until it is accepted.");
        }}
      />
    </>
  );
}

function AddContactDialog({
  open,
  orgId,
  onDismiss,
  onDone,
}: {
  open: boolean;
  orgId: string;
  onDismiss: () => void;
  onDone: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postAdminClients({ name, email, title }, { query: orgId ? { org: orgId } : {} });
      setName("");
      setEmail("");
      setTitle("");
      onDone(name);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the contact.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Add a client contact"
      description="This records a person. It does not create an account and grants no access."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="add-contact" loading={busy} disabled={!name.trim() || !email.trim()}>
            Save contact
          </Button>
        </>
      }
    >
      <form id="add-contact" className="stack" onSubmit={submit}>
        <Field label="Name">
          <Input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="person@company.com"
          />
        </Field>
        <Field label="Title" optional>
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Role" />
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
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
      title="Invite a client contact"
      description="An invitation is queued, not access. It is only access once it is accepted."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="invite" loading={busy} disabled={!email.trim() || !orgId}>
            Send invitation
          </Button>
        </>
      }
    >
      <form id="invite" className="stack" onSubmit={submit}>
        <Field label="Email">
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="client@company.com"
          />
        </Field>
        <Field label="Role" hint="The organization membership this person receives.">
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
