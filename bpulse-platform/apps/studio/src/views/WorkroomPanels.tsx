// Studio-side Gate 3 panels: documents with the scan gate visible, and the
// handover record with its derived completion.
import { useEffect, useRef, useState } from "react";

import {
  documentDownloadUrl,
  getProjectsByIdDocuments,
  getProjectsByIdHandover,
  postAdminDocumentsByIdPublication,
  postAdminDocumentsByIdVersionsByVersionIdRescan,
  putAdminProjectsByIdHandoverItems,
  uploadDocument,
  type Document,
  type HandoverItem,
  type HandoverState,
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
  ProgressBar,
  SectionHeader,
  Select,
  Skeleton,
  Textarea,
  absoluteTime,
  humanize,
  relativeTime,
  toneForStatus,
  useAsync,
  useToast,
} from "@ui";

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Documents ─────────────────────────────────────────────────────────

export function DocumentsPanel({ projectId, orgId }: { projectId: string; orgId: string }) {
  const toast = useToast();
  const documents = useAsync<Document[]>(async () => {
    const page = await getProjectsByIdDocuments(projectId, { query: orgId ? { org: orgId } : {} });
    return page.documents ?? [];
  }, [projectId, orgId]);

  useEffect(() => {
    const onLive = () => documents.reload();
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [documents]);

  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ name: string; percent: number } | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const uploadAbort = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const send = async (file: File) => {
    const abort = new AbortController();
    uploadAbort.current = abort;
    setProgress({ name: file.name, percent: 0 });
    try {
      await uploadDocument({
        targetId: projectId,
        file,
        title: file.name.replace(/\.[^.]+$/, ""),
        category: "other",
        org: orgId || undefined,
        signal: abort.signal,
        onProgress: (sent, total) =>
          setProgress({ name: file.name, percent: Math.round((sent / total) * 100) }),
      });
      toast("success", "Uploaded", "The file is being scanned. Publish it when the scan passes.");
      documents.reload();
    } catch (error) {
      if (abort.signal.aborted) toast("neutral", "Upload cancelled");
      else toast("danger", "Upload failed", error instanceof Error ? error.message : undefined);
    } finally {
      uploadAbort.current = null;
      setProgress(null);
    }
  };

  const setPublication = async (doc: Document, publish: boolean) => {
    try {
      await postAdminDocumentsByIdPublication(doc.id, { publish }, { query: orgId ? { org: orgId } : {} });
      toast(
        "success",
        publish ? "Published to the client" : "Withdrawn",
        publish ? undefined : "Client access ended immediately.",
      );
      documents.reload();
    } catch (error) {
      toast("danger", "That did not go through", error instanceof Error ? error.message : undefined);
    }
  };

  const rescan = async (docId: string, versionId: string) => {
    try {
      await postAdminDocumentsByIdVersionsByVersionIdRescan(docId, versionId, {
        query: orgId ? { org: orgId } : {},
      });
      toast("neutral", "Scan queued");
      documents.reload();
    } catch (error) {
      toast("danger", "Could not queue the scan", error instanceof Error ? error.message : undefined);
    }
  };

  return (
    <section>
      <SectionHeader
        title="Documents"
        description="Files stay private until scanned clean and explicitly published."
        action={
          <Button variant="secondary" size="sm" onClick={() => fileInput.current?.click()}>
            <Icon name="plus" size={13} />
            Upload
          </Button>
        }
      />
      <Card padded={false}>
        <input
          ref={fileInput}
          type="file"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void send(file);
            event.target.value = "";
          }}
        />

        {progress ? (
          <div className="upload-progress">
            <span>
              Uploading {progress.name} — {progress.percent}%
            </span>
            <ProgressBar value={progress.percent} label={`Uploading ${progress.name}`} />
            <Button variant="ghost" size="sm" onClick={() => uploadAbort.current?.abort()}>
              Cancel
            </Button>
          </div>
        ) : null}

        <div
          className={`upload-drop${dragging ? " upload-drop--active" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files?.[0];
            if (file) void send(file);
          }}
        >
          <Icon name="save" size={18} />
          <span>Drop a file here, or use Upload. 50 MB per file.</span>
        </div>

        {documents.loading ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={2} />
          </div>
        ) : (documents.data ?? []).length === 0 ? null : (
          <ul className="document-list">
            {(documents.data ?? []).map((doc) => {
              const latest = doc.versions[0];
              return (
                <li key={doc.id} className="document-row">
                  <span className="document-row__icon" aria-hidden="true">
                    <Icon name="save" size={15} />
                  </span>
                  <div className="document-row__text">
                    <p className="document-row__title">{doc.title}</p>
                    <p className="document-row__meta">
                      {humanize(doc.category)}
                      {latest ? ` · ${latest.filename} · ${formatBytes(latest.byte_size)}` : ""}
                      {latest && latest.scan_status !== "clean" ? (
                        <>
                          {" · "}
                          <span className={`document-row__scan--${latest.scan_status}`}>
                            {latest.scan_status === "pending"
                              ? "scanning…"
                              : latest.scan_status === "infected"
                                ? `quarantined (${latest.scan_detail || "malware found"})`
                                : "scan failed"}
                          </span>
                        </>
                      ) : null}
                      {latest ? (
                        <>
                          {" · "}
                          <span title={absoluteTime(latest.uploaded_at)}>
                            {relativeTime(latest.uploaded_at)}
                          </span>
                        </>
                      ) : null}
                    </p>
                    {doc.versions.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setHistoryId((current) => (current === doc.id ? null : doc.id))}
                      >
                        {historyId === doc.id ? "Hide versions" : "Version history"}
                      </Button>
                    ) : null}
                    {historyId === doc.id ? (
                      <ul className="document-history">
                        {doc.versions.slice(1).map((version) => (
                          <li key={version.id}>
                            Version {version.number} · {version.filename}
                            {version.scan_status === "clean" ? (
                              <>
                                {" · "}
                                <a
                                  href={documentDownloadUrl(doc.id, version.id, { org: orgId || undefined })}
                                  download={version.filename}
                                >
                                  Download
                                </a>
                              </>
                            ) : (
                              <span className="muted"> · unavailable</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <div className="cluster" style={{ gap: 6 }}>
                    <Badge tone={doc.status === "published" ? "green" : "neutral"}>
                      {humanize(doc.status)}
                    </Badge>
                    {latest?.scan_status === "clean" ? (
                      <>
                        <a
                          className="btn btn--ghost btn--sm"
                          href={documentDownloadUrl(doc.id, latest.id, { org: orgId || undefined })}
                          download={latest.filename}
                        >
                          Download
                        </a>
                        <Button
                          variant={doc.status === "published" ? "ghost" : "secondary"}
                          size="sm"
                          onClick={() => void setPublication(doc, doc.status !== "published")}
                        >
                          {doc.status === "published" ? "Withdraw" : "Publish"}
                        </Button>
                      </>
                    ) : latest && latest.scan_status !== "pending" ? (
                      <Button variant="ghost" size="sm" onClick={() => void rescan(doc.id, latest.id)}>
                        Scan again
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}

// ── Handover ─────────────────────────────────────────────────────────

const AREAS = [
  { value: "source_code", label: "Source code" },
  { value: "hosting", label: "Hosting" },
  { value: "domains", label: "Domains" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "documentation", label: "Documentation" },
  { value: "services", label: "Third-party services" },
  { value: "responsibilities", label: "Outstanding responsibilities" },
  { value: "instructions", label: "Operating instructions" },
];

export function HandoverPanel({ projectId, orgId }: { projectId: string; orgId: string }) {
  const toast = useToast();
  const state = useAsync<HandoverState>(
    () => getProjectsByIdHandover(projectId, { query: orgId ? { org: orgId } : {} }),
    [projectId, orgId],
  );
  const [editing, setEditing] = useState<HandoverItem | null | "new">(null);

  const data = state.data;
  const closed = Boolean(data?.confirmation);
  const percent = data && data.applicable > 0 ? (data.done / data.applicable) * 100 : 0;

  const cycle = async (item: HandoverItem) => {
    const next =
      item.status === "pending" ? "in_progress" : item.status === "in_progress" ? "done" : "pending";
    try {
      await putAdminProjectsByIdHandoverItems(
        projectId,
        { item_id: item.id, area: item.area, title: item.title, detail: item.detail, status: next, owner_name: item.owner_name },
        { query: orgId ? { org: orgId } : {} },
      );
      state.reload();
    } catch (error) {
      toast("danger", "Could not update the item", error instanceof Error ? error.message : undefined);
    }
  };

  return (
    <section>
      <SectionHeader
        title="Handover"
        description="Giving the product back. The client confirms only when every applicable item is done."
        action={
          !closed ? (
            <Button variant="ghost" size="sm" onClick={() => setEditing("new")}>
              <Icon name="plus" size={13} />
              Item
            </Button>
          ) : undefined
        }
      />
      <Card padded={false}>
        {state.loading || !data ? (
          <div className="stack stack--sm" style={{ padding: 20 }}>
            <Skeleton lines={2} />
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState
            title="No handover prepared"
            body="Add the items that return ownership: code, hosting, domains, services, instructions."
            action={
              <Button variant="secondary" size="sm" onClick={() => setEditing("new")}>
                Start the handover
              </Button>
            }
          />
        ) : (
          <>
            <div className="handover-head">
              <ProgressBar
                value={percent}
                label={`${data.done} of ${data.applicable} handover items complete`}
                tone={data.done === data.applicable ? "green" : "blue"}
              />
              <span className="handover-head__count tabular">
                {data.done}/{data.applicable}
              </span>
            </div>
            <ul className="handover-list">
              {data.items.map((item) => (
                <li key={item.id} className="handover-item">
                  <span className={`handover-item__mark handover-item__mark--${item.status}`} aria-hidden="true">
                    {item.status === "done" ? <Icon name="check" size={11} /> : null}
                  </span>
                  <div className="handover-item__text">
                    <p className="handover-item__title">
                      {item.title}
                      <span className="handover-item__area">
                        {AREAS.find((a) => a.value === item.area)?.label ?? humanize(item.area)}
                      </span>
                    </p>
                    {item.detail ? <p className="handover-item__detail">{item.detail}</p> : null}
                  </div>
                  {!closed ? (
                    <div className="cluster" style={{ gap: 6 }}>
                      <Button variant="ghost" size="sm" onClick={() => void cycle(item)}>
                        <Badge tone={toneForStatus(item.status === "done" ? "completed" : item.status)}>
                          {humanize(item.status)}
                        </Badge>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditing(item)}>
                        Edit
                      </Button>
                    </div>
                  ) : (
                    <Badge tone={toneForStatus(item.status === "done" ? "completed" : item.status)}>
                      {humanize(item.status)}
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
            {data.confirmation ? (
              <div className="handover-foot">
                <p className="handover-confirmed">
                  <Icon name="check" size={13} />
                  <span>
                    <strong>{data.confirmation.confirmed_name || "The client"}</strong> confirmed
                    receipt{" "}
                    <span title={absoluteTime(data.confirmation.confirmed_at)}>
                      {relativeTime(data.confirmation.confirmed_at)}
                    </span>
                    . The record is closed.
                  </span>
                </p>
              </div>
            ) : null}
          </>
        )}
      </Card>

      <HandoverItemDialog
        state={editing}
        projectId={projectId}
        orgId={orgId}
        onDismiss={() => setEditing(null)}
        onDone={() => {
          setEditing(null);
          state.reload();
        }}
      />
    </section>
  );
}

function HandoverItemDialog({
  state,
  projectId,
  orgId,
  onDismiss,
  onDone,
}: {
  state: HandoverItem | null | "new";
  projectId: string;
  orgId: string;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const editing = state !== null && state !== "new" ? state : null;
  const open = state !== null;

  const [area, setArea] = useState("source_code");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [status, setStatus] = useState("pending");
  const [owner, setOwner] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seeded, setSeeded] = useState<string | null>(null);

  // Seed the form when a different item opens.
  const seedKey = editing ? editing.id : state === "new" ? "new" : null;
  if (open && seedKey !== seeded) {
    setSeeded(seedKey);
    setArea(editing?.area ?? "source_code");
    setTitle(editing?.title ?? "");
    setDetail(editing?.detail ?? "");
    setStatus(editing?.status ?? "pending");
    setOwner(editing?.owner_name ?? "");
    setError("");
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await putAdminProjectsByIdHandoverItems(
        projectId,
        {
          ...(editing ? { item_id: editing.id } : {}),
          area,
          title,
          detail,
          status,
          owner_name: owner,
        },
        { query: orgId ? { org: orgId } : {} },
      );
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the item.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title={editing ? "Edit handover item" : "Add handover item"}
      description="Record where ownership moved — never the credential itself."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="handover-item" loading={busy} disabled={title.trim().length < 2}>
            Save item
          </Button>
        </>
      }
    >
      <form id="handover-item" className="stack" onSubmit={submit}>
        <Field label="Area">
          <Select value={area} onChange={(e) => setArea(e.target.value)}>
            {AREAS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Title">
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Repository transferred" />
        </Field>
        <Field label="Detail" optional hint="What moved, to whom, and how to verify it.">
          <Textarea rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="pending">Pending</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
            <option value="not_applicable">Not applicable</option>
          </Select>
        </Field>
        <Field label="Responsible" optional>
          <Input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Name" />
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}
