import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ApiError,
  getConversations,
  getConversationsByIdDraft,
  getConversationsByIdMessages,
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
  EmptyState,
  Icon,
  MessageStream,
  PageHeader,
  SearchInput,
  Tabs,
  ThreadRow,
  humanize,
  mergeStream,
  relativeTime,
  useToast,
  type StreamMessage,
} from "@ui";

type LocalMessage = StreamMessage & { createdAt: string };

function streamFrom(message: Message, orgId: string): StreamMessage {
  return {
    id: message.id,
    author: message.author_name || "Client",
    mine: message.author_kind === "staff",
    body: message.body,
    createdAt: message.created_at ?? "",
    status: message.status === "withdrawn" ? "withdrawn" : message.author_kind === "staff" ? "sent" : undefined,
    attachments: (message.attachments ?? []).map((file) => ({
      name: file.filename || file.title,
      href: documentDownloadUrl(file.document_id, file.version_id, { org: orgId || undefined, inline: true }),
      status: file.scan_status,
    })),
  };
}

export function StudioInbox({ orgId }: { orgId: string }) {
  const toast = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [mobilePane, setMobilePane] = useState<"list" | "detail">("list");

  const load = useCallback(async () => {
    try {
      const page = await getConversations({ query: orgId ? { org: orgId } : {} });
      const next = page.conversations ?? [];
      setConversations(next);
      setError("");
      setSelected((current) => current ?? next[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load conversations.");
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  useEffect(() => {
    const onLive = () => void load();
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [load]);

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
        (conversation.project_name ?? "").toLowerCase().includes(term) ||
        (conversation.last_message_preview ?? "").toLowerCase().includes(term)
      );
    });
  }, [conversations, filter, query]);

  const active = conversations.find((conversation) => conversation.id === selected) ?? null;

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Client conversations"
        compact
        description={
          orgId
            ? `${unreadTotal} unread across ${conversations.length} thread${conversations.length === 1 ? "" : "s"}.`
            : "Choose an organization to see its conversations."
        }
        actions={
          <Button variant="secondary" onClick={() => void load()}>
            Refresh
          </Button>
        }
      />

      {error ? (
        <Card className="page-notice">
          <p className="notice notice--warn">{error}</p>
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
            {loading ? (
              <div className="stack stack--sm" style={{ padding: 8 }}>
                <ThreadSkeleton />
                <ThreadSkeleton />
              </div>
            ) : visible.length === 0 ? (
              <EmptyState
                icon={<Icon name="inbox" size={18} />}
                title="No conversations"
                body="When a client starts a thread, it appears here."
              />
            ) : (
              visible.map((conversation) => (
                <ThreadRow
                  key={conversation.id}
                  title={conversation.topic || conversation.project_name || "Conversation"}
                  subtitle={conversation.project_name || undefined}
                  preview={conversation.last_message_preview || "No messages yet."}
                  who={conversation.last_message_author || "Client"}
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
            <StaffConversation
              key={active.id}
              conversation={active}
              orgId={orgId}
              onBack={() => setMobilePane("list")}
              onSent={() => void load()}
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

function StaffConversation({
  conversation,
  orgId,
  onBack,
  onSent,
  onToast,
}: {
  conversation: Conversation;
  orgId: string;
  onBack: () => void;
  onSent: () => void;
  onToast: ReturnType<typeof useToast>;
}) {
  const scope = orgId ? { org: orgId } : {};
  const [messages, setMessages] = useState<StreamMessage[]>([]);
  const [local, setLocal] = useState<LocalMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const revisionRef = useRef(0);
  const saveTimer = useRef<number | undefined>(undefined);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const page = await getConversationsByIdMessages(conversation.id, {
        query: { limit: 50, ...scope },
      });
      setMessages((page.messages ?? []).map((message) => streamFrom(message, orgId)));
      const stored = await getConversationsByIdDraft(conversation.id, { query: scope }).catch(() => null);
      revisionRef.current = stored?.draft?.revision ?? 0;
      setDraft((current) => (current === "" ? (stored?.draft?.body ?? "") : current));
      await postConversationsByIdRead(conversation.id, { query: scope }).catch(() => undefined);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this conversation.");
    } finally {
      setLoading(false);
    }
  }, [conversation.id, orgId]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    const onLive = (event: Event) => {
      const detail = (event as CustomEvent<{ type?: string; conversation?: string }>).detail;
      if (!detail?.type || detail.type === "message.created") {
        if (!detail?.conversation || detail.conversation === conversation.id) void loadMessages();
      }
    };
    window.addEventListener("bpulse:workspace", onLive);
    return () => window.removeEventListener("bpulse:workspace", onLive);
  }, [conversation.id, loadMessages]);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  const queueDraft = (value: string) => {
    window.clearTimeout(saveTimer.current);
    if (!value.trim()) return;
    saveTimer.current = window.setTimeout(() => {
      void putConversationsByIdDraft(
        conversation.id,
        { body: value, expected_revision: revisionRef.current },
        { query: scope },
      )
        .then((saved) => {
          revisionRef.current = saved.revision ?? revisionRef.current;
        })
        .catch(() => undefined);
    }, 900);
  };

  const send = async () => {
    const body = draft.trim();
    if ((!body && !pendingFile) || sending) return;
    const operationId = crypto.randomUUID();
    const tempId = `local-${operationId}`;
    setSending(true);
    setLocal((current) => [
      ...current,
      { id: tempId, author: "You", mine: true, body: body || pendingFile?.name || "Shared a file", createdAt: new Date().toISOString(), status: "pending" },
    ]);
    setDraft("");
    const file = pendingFile;
    setPendingFile(null);
    try {
      const documentIds: string[] = [];
      if (file) {
        if (!conversation.project_id) throw new ApiError(400, { detail: "Attach a file from a project conversation." });
        const uploaded = await uploadDocument({
          targetId: conversation.project_id,
          file,
          title: file.name,
          category: "other",
          org: orgId || undefined,
          studio: true,
          conversationId: conversation.id,
        });
        documentIds.push(uploaded.id);
      }
      const sent = await postConversationsByIdMessages(
        conversation.id,
        { body: body || "Shared a file", operation_id: operationId, document_ids: documentIds },
        { query: scope },
      );
      setLocal((current) => current.filter((item) => item.id !== tempId));
      setMessages((current) => [...current, streamFrom(sent, orgId)]);
      onSent();
    } catch (err) {
      setLocal((current) =>
        current.map((item) =>
          item.id === tempId ? { ...item, status: "failed", onRetry: () => retry(item) } : item,
        ),
      );
      setDraft(body);
      if (file) setPendingFile(file);
      setError(err instanceof ApiError ? err.message : "Your message was not sent.");
      onToast("danger", "Message not sent");
    } finally {
      setSending(false);
    }
  };

  const retry = (item: LocalMessage) => {
    setLocal((current) => current.filter((entry) => entry.id !== item.id));
    setDraft(item.body);
    setError("");
  };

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
        items={mergeStream(messages, local)}
        loading={loading}
        error={error}
        onRetryLoad={() => void loadMessages()}
        emptyTitle="No messages yet"
        emptyBody="Reply to start the record."
        selfLabel="You"
        otherLabel="Client"
      />

      <input
        ref={fileRef}
        type="file"
        hidden
        onChange={(event) => {
          setPendingFile(event.target.files?.[0] ?? null);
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
        placeholder="Reply to the client…"
        error={messages.length > 0 ? error : undefined}
        onDismissError={() => setError("")}
        onAttach={conversation.project_id ? () => fileRef.current?.click() : undefined}
        attachLabel={pendingFile ? pendingFile.name : "Attach a file"}
        canSend={Boolean(draft.trim() || pendingFile)}
      />
    </>
  );
}
