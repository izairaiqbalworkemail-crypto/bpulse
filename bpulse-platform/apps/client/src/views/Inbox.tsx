import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ApiError,
  getConversations,
  getConversationsByIdDraft,
  getConversationsByIdMessages,
  getProjects,
  postConversations,
  postConversationsByIdMessages,
  postConversationsByIdRead,
  putConversationsByIdDraft,
  uploadDocument,
  documentDownloadUrl,
  type Conversation,
  type Message,
} from "@api";
import {
  Badge,
  Button,
  Card,
  Composer,
  Dialog,
  EmptyState,
  Field,
  Icon,
  Input,
  MessageStream,
  PageHeader,
  SearchInput,
  Select,
  Tabs,
  ThreadRow,
  humanize,
  mergeStream,
  relativeTime,
  useAsync,
  useToast,
  type StreamMessage,
} from "@ui";

type LocalMessage = StreamMessage & { createdAt: string };

function streamFrom(message: Message, mineKind: "client" | "staff"): StreamMessage {
  return {
    id: message.id,
    author: message.author_name || (mineKind === "client" ? "Studio" : "Client"),
    mine: message.author_kind === mineKind,
    body: message.body,
    createdAt: message.created_at ?? "",
    status: message.status === "withdrawn" ? "withdrawn" : message.author_kind === mineKind ? "sent" : undefined,
    attachments: (message.attachments ?? []).map((file) => ({
      name: file.filename || file.title,
      href: documentDownloadUrl(file.document_id, file.version_id, { inline: true }),
      status: file.scan_status,
    })),
  };
}

export function Inbox({ openId }: { openId?: string | null }) {
  const toast = useToast();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [mobilePane, setMobilePane] = useState<"list" | "detail">("list");
  const [compose, setCompose] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const page = await getConversations();
      const next = page.conversations ?? [];
      setConversations(next);
      setListError("");
      setSelected((current) => current ?? next[0]?.id ?? null);
    } catch (error) {
      setListError(error instanceof ApiError ? error.message : "Could not load your inbox.");
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (openId) {
      setSelected(openId);
      setMobilePane("detail");
    }
  }, [openId]);

  useEffect(() => {
    const onLive = () => void loadConversations();
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [loadConversations]);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, conversation) => sum + (conversation.unread ?? 0), 0),
    [conversations],
  );

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return conversations.filter((conversation) => {
      if (filter === "unread" && !conversation.unread) return false;
      if (!term) return true;
      return (
        (conversation.topic ?? "").toLowerCase().includes(term) ||
        (conversation.last_message_preview ?? "").toLowerCase().includes(term) ||
        (conversation.project_name ?? "").toLowerCase().includes(term)
      );
    });
  }, [conversations, filter, query]);

  const active = conversations.find((conversation) => conversation.id === selected) ?? null;

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Conversations"
        compact
        description={
          unreadTotal > 0
            ? `${unreadTotal} unread across ${conversations.length} thread${conversations.length === 1 ? "" : "s"}.`
            : "Everything is read."
        }
        actions={
          <Button variant="primary" size="sm" onClick={() => setCompose(true)} arrow>
            New conversation
          </Button>
        }
      />

      {listError ? (
        <Card className="page-notice">
          <p className="notice notice--warn">{listError}</p>
        </Card>
      ) : null}

      <div className={`inbox ${mobilePane === "detail" ? "inbox--detail" : "inbox--list"}`}>
        <div className="inbox__aside">
          <div className="inbox__aside-head">
            <SearchInput
              label="Search conversations"
              placeholder="Search conversations"
              value={query}
              onChange={setQuery}
            />
            <div className="inbox__aside-bar">
              <Tabs
                label="Conversation filter"
                value={filter}
                onChange={setFilter}
                items={[
                  { value: "all", label: "All", count: conversations.length },
                  { value: "unread", label: "Unread", count: unreadTotal },
                ]}
              />
            </div>
          </div>

          <div className="inbox__threads">
            {listLoading ? (
              <div className="stack stack--sm" style={{ padding: 8 }}>
                <ThreadSkeleton />
                <ThreadSkeleton />
                <ThreadSkeleton />
              </div>
            ) : visible.length === 0 ? (
              <EmptyState
                icon={<Icon name="inbox" size={18} />}
                title={conversations.length === 0 ? "No conversations yet" : "Nothing matches"}
                body={
                  conversations.length === 0
                    ? "When the studio replies to a request, the thread appears here."
                    : "Try a different search, or switch back to all conversations."
                }
                action={
                  conversations.length === 0 ? (
                    <Button variant="secondary" size="sm" onClick={() => setCompose(true)}>
                      Start a conversation
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setQuery("");
                        setFilter("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  )
                }
              />
            ) : (
              visible.map((conversation) => (
                <ThreadRow
                  key={conversation.id}
                  title={conversation.topic || conversation.project_name || "Project conversation"}
                  subtitle={
                    conversation.project_name && conversation.topic ? conversation.project_name : undefined
                  }
                  preview={conversation.last_message_preview || "No messages yet."}
                  who={conversation.last_message_author || "Studio"}
                  time={relativeTime(conversation.last_message_at)}
                  unread={(conversation.unread ?? 0) > 0}
                  current={conversation.id === selected}
                  onOpen={() => {
                    setSelected(conversation.id);
                    setMobilePane("detail");
                  }}
                />
              ))
            )}
          </div>
        </div>

        <div className="inbox__pane">
          {active ? (
            <ConversationPane
              key={active.id}
              conversation={active}
              onBack={() => setMobilePane("list")}
              onSent={() => void loadConversations()}
              onToast={toast}
            />
          ) : (
            <div className="pane__empty">
              <EmptyState
                icon={<Icon name="inbox" size={18} />}
                title="Select a conversation"
                body="Choose a thread on the left to read it and reply."
              />
            </div>
          )}
        </div>
      </div>

      <NewConversationDialog
        open={compose}
        onDismiss={() => setCompose(false)}
        onCreated={(conversation) => {
          setCompose(false);
          void loadConversations().then(() => {
            setSelected(conversation.id);
            setMobilePane("detail");
          });
        }}
      />
    </>
  );
}

function ThreadSkeleton() {
  return (
    <div className="thread" aria-hidden="true">
      <span className="avatar avatar--sm" />
      <span className="thread__main">
        <span className="skeleton__line" style={{ width: "70%" }} />
        <span className="skeleton__line" style={{ width: "92%" }} />
      </span>
    </div>
  );
}

// ── Conversation ──────────────────────────────────────────────────────

function ConversationPane({
  conversation,
  onBack,
  onSent,
  onToast,
}: {
  conversation: Conversation;
  onBack: () => void;
  onSent: () => void;
  onToast: ReturnType<typeof useToast>;
}) {
  const [messages, setMessages] = useState<StreamMessage[]>([]);
  const [local, setLocal] = useState<LocalMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [draftState, setDraftState] = useState<"idle" | "saving" | "saved" | "conflict">("idle");
  const [sending, setSending] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadAbort = useRef<AbortController | null>(null);

  const revisionRef = useRef(0);
  const saveTimer = useRef<number | undefined>(undefined);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const page = await getConversationsByIdMessages(conversation.id, { query: { limit: 50 } });
      setMessages((page.messages ?? []).map((message) => streamFrom(message, "client")));
      setError("");

      // A draft survives a refresh, so an interrupted reply is not lost.
      const stored = await getConversationsByIdDraft(conversation.id).catch(() => null);
      revisionRef.current = stored?.draft?.revision ?? 0;
      setDraft((current) => (current === "" ? (stored?.draft?.body ?? "") : current));

      await postConversationsByIdRead(conversation.id).catch(() => undefined);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this conversation.");
    } finally {
      setLoading(false);
    }
  }, [conversation.id]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    const onLive = (event: Event) => {
      const detail = (event as CustomEvent<{ type?: string; conversation?: string }>).detail;
      if (detail?.type === "message.created" && detail.conversation === conversation.id) {
        void loadMessages();
      }
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [conversation.id, loadMessages]);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  const queueDraft = (value: string) => {
    window.clearTimeout(saveTimer.current);
    if (!value.trim()) return;
    setDraftState("saving");
    saveTimer.current = window.setTimeout(async () => {
      try {
        const saved = await putConversationsByIdDraft(conversation.id, {
          body: value,
          expected_revision: revisionRef.current,
        });
        revisionRef.current = saved.revision ?? revisionRef.current;
        setDraftState("saved");
      } catch (err) {
        setDraftState(err instanceof ApiError && err.status === 409 ? "conflict" : "idle");
      }
    }, 900);
  };

  const send = async () => {
    const body = draft.trim();
    if ((!body && !pendingFile) || sending) return;

    const operationId = crypto.randomUUID();
    const tempId = `local-${operationId}`;
    setSending(true);
    setError("");

    setLocal((current) => [
      ...current,
      {
        id: tempId,
        author: "You",
        mine: true,
        body: body || pendingFile?.name || "Shared a file",
        createdAt: new Date().toISOString(),
        status: "pending",
      },
    ]);
    setDraft("");
    const file = pendingFile;
    setPendingFile(null);
    window.clearTimeout(saveTimer.current);

    try {
      const documentIds: string[] = [];
      if (file) {
        if (!conversation.project_id) throw new ApiError(400, { detail: "Attach a file from a project conversation." });
        const abort = new AbortController();
        uploadAbort.current = abort;
        const uploaded = await uploadDocument({
          targetId: conversation.project_id,
          file,
          title: file.name,
          category: "other",
          conversationId: conversation.id,
          signal: abort.signal,
        });
        documentIds.push(uploaded.id);
      }
      const sent = await postConversationsByIdMessages(conversation.id, {
        body: body || "Shared a file",
        operation_id: operationId,
        document_ids: documentIds,
      });
      setLocal((current) => current.filter((item) => item.id !== tempId));
      setMessages((current) => [...current, streamFrom(sent, "client")]);
      setDraftState("idle");
      await putConversationsByIdDraft(conversation.id, { body: "" })
        .then((saved) => {
          revisionRef.current = saved.revision ?? revisionRef.current;
        })
        .catch(() => undefined);
      onSent();
    } catch (err) {
      // The text is put back in the composer and the attempt stays visible, so
      // nothing the person wrote is lost.
      setLocal((current) =>
        current.map((item) =>
          item.id === tempId ? { ...item, status: "failed", onRetry: () => retry(item) } : item,
        ),
      );
      setDraft(body);
      if (file) setPendingFile(file);
      setError(err instanceof ApiError ? err.message : "Your message was not sent.");
      onToast("danger", "Message not sent", "Your text is still here. Retry when you are ready.");
    } finally {
      uploadAbort.current = null;
      setSending(false);
    }
  };

  const retry = (item: LocalMessage) => {
    setLocal((current) => current.filter((entry) => entry.id !== item.id));
    setDraft(item.body);
    setError("");
  };

  const stream = mergeStream(messages, local);
  const hint =
    draftState === "conflict" ? (
      <span style={{ color: "var(--amber)" }}>Saved in another tab. Your text is still here.</span>
    ) : draftState === "saved" ? (
      "Draft saved"
    ) : undefined;

  return (
    <>
      <div className="pane__head">
        <Button variant="ghost" size="sm" className="pane__back" onClick={onBack}>
          <Icon name="arrowLeft" size={15} />
          All
        </Button>
        <div className="grow">
          <p className="pane__title">{conversation.topic || conversation.project_name || "Conversation"}</p>
          <p className="pane__sub">
            {conversation.project_name ? `${conversation.project_name} · ` : ""}
            {conversation.participant_count ?? 0} participant
            {conversation.participant_count === 1 ? "" : "s"}
          </p>
        </div>
        <Badge tone={conversation.status === "open" ? "green" : "neutral"} dot>
          {humanize(conversation.status)}
        </Badge>
      </div>

      <MessageStream
        items={stream}
        loading={loading}
        error={error}
        onRetryLoad={() => void loadMessages()}
        scrollKey={stream.length}
        emptyTitle="No messages yet"
        emptyBody="Send the first message. It becomes part of the project record."
      />

      <input
        ref={fileRef}
        type="file"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          setPendingFile(file);
          event.target.value = "";
        }}
      />
      <Composer
        value={draft}
        onChange={(value) => {
          setDraft(value);
          queueDraft(value);
        }}
        onSend={() => void send()}
        sending={sending}
        placeholder={`Reply to ${conversation.topic || "this conversation"}…`}
        hint={hint}
        error={messages.length > 0 ? error : undefined}
        onDismissError={() => setError("")}
        onAttach={conversation.project_id ? () => fileRef.current?.click() : undefined}
        attachLabel={pendingFile ? pendingFile.name : "Attach a file"}
        canSend={Boolean(draft.trim() || pendingFile)}
      />
      {sending ? (
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => uploadAbort.current?.abort()}>
          Cancel upload
        </button>
      ) : null}
    </>
  );
}

// ── New conversation ──────────────────────────────────────────────────

function NewConversationDialog({
  open,
  onDismiss,
  onCreated,
}: {
  open: boolean;
  onDismiss: () => void;
  onCreated: (conversation: Conversation) => void;
}) {
  const projects = useAsync(async () => {
    const page = await getProjects();
    return page.projects ?? [];
  }, [open]);

  const [projectId, setProjectId] = useState("");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await postConversations({
        topic: topic.trim(),
        ...(projectId ? { project_id: projectId } : {}),
      });
      setTopic("");
      setProjectId("");
      onCreated(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start the conversation.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title="Start a conversation"
      description="It belongs to a project when you choose one, so the studio sees the context."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onDismiss} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="new-conversation" loading={busy} disabled={!topic.trim()}>
            Start conversation
          </Button>
        </>
      }
    >
      <form id="new-conversation" className="stack" onSubmit={submit}>
        <Field label="Topic" hint="A short, specific subject line works best.">
          <Input
            required
            value={topic}
            maxLength={120}
            placeholder="e.g. Token migration order"
            onChange={(event) => setTopic(event.target.value)}
          />
        </Field>
        <Field label="Project" optional hint="Leave empty for a general question.">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">No project</option>
            {(projects.data ?? []).map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </Field>
        {error ? <p className="notice notice--warn">{error}</p> : null}
      </form>
    </Dialog>
  );
}
