import { RecordDecisionDialog } from "./DeliveryPanel";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ApiError,
  getConversations,
  getProjectsByIdMembers,
  postConversationsByIdMessages,
  uploadDocument,
  type Conversation,
} from "@api";
import {
  Badge,
  Button,
  Card,
  Composer,
  EmptyState,
  Icon,
  MessageStream,
  useThread,
  useAsync,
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
              key={orgId + active.id}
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
  const {messages,loading,error,setError,draft,setDraft,queueDraft,draftState,ready,
    sent: committed,reply,controls,flush,loadMessages} = useThread(conversation.id,orgId);
  const [source,setSource] = useState<StreamMessage>();
  const people = useAsync(async()=>{
    if (!source || !conversation.project_id) return [];
    return (await getProjectsByIdMembers(conversation.project_id,{query:{org:orgId}})).members ?? [];
  },[source,conversation.project_id,orgId]);
  const [local, setLocal] = useState<LocalMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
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
    flush();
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
        { body: body || "Shared a file", operation_id: operationId, reply_to_id: reply?.id, document_ids: documentIds },
        { query: scope },
      );
      setLocal((current) => current.filter((item) => item.id !== tempId));
      committed(sent);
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

      {source && conversation.project_id && <RecordDecisionDialog
        open source={source} projectId={conversation.project_id} orgId={orgId} members={people.data ?? []}
        updates={[]} milestones={[]} onDismiss={()=>setSource(undefined)}
        onDone={()=>{setSource(undefined);onToast("success","Proposal published")}} />}
      <MessageStream
        onPropose={conversation.project_id ? setSource : undefined}
        controls={controls}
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
        onChange={queueDraft}
        disabled={!ready || sending}
        onSend={() => void send()}
        sending={sending}
        hint={draftState === "conflict" ? "Draft could not be saved. Copy your text before reopening." : draftState==="saved" ? "Draft saved" : undefined}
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
