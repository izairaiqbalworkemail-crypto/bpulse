import { useEffect, useRef, useState } from "react";
import {
  postConversationsByIdMessages, getConversationsByIdDraft, getConversationsByIdMessages, postConversationsByIdRead,
  postMessagesByIdSave, putConversationsByIdDraft, documentDownloadUrl, type Message,
} from "@api";
import type { StreamMessage } from "./conversation";

function present(row: Message, org?: string): StreamMessage {
  return {
    id: row.id, author: row.author_name || "Participant", mine: Boolean(row.mine),
    body: row.body, createdAt: row.created_at ?? "", saved: row.saved, replyTo: row.reply_to_id,
    role: row.author_kind === "staff" ? "Studio" : "Client",
    attachments: row.attachments?.map(file => ({
      name: file.filename || file.title, status: file.scan_status,
      href: documentDownloadUrl(file.document_id, file.version_id, {org}),
    })),
  };
}

// The parent keys this hook by conversation. Drafts load once per visit.
// Live updates refresh the visible thread without replacing unsent text.
export function useThread(id: string, org?: string) {
  const [messages,setMessages] = useState<StreamMessage[]>([]);
  const [reply,setReply] = useState<StreamMessage>();
  const [query,setQuery] = useState("");
  const [saved,setSaved] = useState(false);
  const [cursor,setCursor] = useState("");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [draft,setDraft] = useState("");
  const [ready,setReady] = useState(false);
  const [draftState,setDraftState] = useState<"idle"|"saving"|"saved"|"conflict">("idle");
  const revision = useRef(0);
  const write = useRef(Promise.resolve());
  const pending = useRef<string | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const generation = useRef(0);
  const pane = useRef<HTMLDivElement>(null);
  const markRead = () => {
    if (pane.current?.getClientRects().length && !document.hidden && !query && !saved)
      void postConversationsByIdRead(id,{query:{org}}).catch(()=>undefined);
  };

  function flush() {
    window.clearTimeout(timer.current);
    const body = pending.current;
    pending.current = undefined;
    if (body === undefined) return;
    write.current = write.current.then(async () => {
      try {
        const result = await putConversationsByIdDraft(id,{body,expected_revision:revision.current},{query:{org}});
        revision.current = result.revision ?? revision.current;
        if (pending.current === undefined) setDraftState(body ? "saved" : "idle");
      } catch {
        setDraftState("conflict");
      }
    });
  }

  useEffect(() => {
    let active = true;
    getConversationsByIdDraft(id,{query:{org}}).then(({draft}) => {
      if (!active) return;
      revision.current = draft?.revision ?? 0;
      setDraft(draft?.body ?? "");
      setReady(true);
    }).catch(() => { if (active) setError("Could not open this draft. Reopen the thread to retry."); });
    const hide = () => flush();
    window.addEventListener("pagehide",hide);
    return () => { active = false; window.removeEventListener("pagehide",hide); flush(); };
  },[id,org]);

  function queueDraft(value: string) {
    setDraft(value);
    setDraftState("saving");
    pending.current = value;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush,500);
  }

  async function loadMessages(before = "", live = false) {
    const request = ++generation.current;
    try {
      const page = await getConversationsByIdMessages(id,{query:{org,limit:50,before,q:query,saved}});
      if (generation.current !== request) return;
      const rows = (page.messages ?? []).map(row => present(row,org));
      setMessages(current => {
        if (!before && !live) return rows;
        const map = new Map(current.map(row=>[row.id,row]));
        for (const row of rows) map.set(row.id,row);
        return Array.from(map.values());
      });
      if (!live) setCursor(page.next ?? "");
      setError("");
      if (!before) markRead();
    } catch (err) {
      if (request !== generation.current) return;
      setMessages([]);
      setReply(undefined);
      setError(err instanceof Error ? err.message : "Could not load messages.");
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry=>entry.isIntersecting)) markRead();
    });
    if (pane.current) observer.observe(pane.current);
    setLoading(true);
    setCursor("");
    const queued = window.setTimeout(()=>void loadMessages(),query ? 220 : 0);
    const refresh = (event: Event) => {
      const hint = (event as CustomEvent).detail;
      if (hint?.type === "message.created" && hint.conversation === id) void loadMessages("",true);
    };
    window.addEventListener("bpulse:workspace",refresh);
    return () => {
      observer.disconnect();
      generation.current++;
      window.clearTimeout(queued);
      window.removeEventListener("bpulse:workspace",refresh);
    };
  },[id,org,saved,query]);

  async function toggle(message: StreamMessage) {
    try {
      const result = await postMessagesByIdSave(message.id,{query:{org}});
      setMessages(current => current.map(row => row.id === message.id ? {...row,saved:result.saved} : row)
        .filter(row=>!saved || row.saved));
    } catch { setError("Could not update your saved messages."); }
  }

  async function request(source:string,operation:string,outcome:string,criteria:string){
    const row=await postConversationsByIdMessages(id,{
      reply_to_id:source, operation_id:operation, body:outcome,request:{outcome,criteria}
    },{query:{org}});
    // Keep an unrelated draft and its reply target intact.
    if(saved || query){setSaved(false);setQuery("")}
    else setMessages(current=>[...current.filter(item=>item.id!==row.id),present(row,org)]);
  }

  function sent(row: Message) {
    if (saved || query) {setSaved(false);setQuery("");}
    else setMessages(current=>[...current.filter(item=>item.id!==row.id),present(row,org)]);
    setReply(undefined);
    pending.current = "";
    flush();
  }
  return {messages,loading,error,setError,draft,setDraft,queueDraft,draftState,ready,
    sent,reply,flush,loadMessages,
    controls:{request,pane,query,setQuery,saved,setSaved,toggle,reply,setReply,more:cursor ? ()=>loadMessages(cursor) : undefined}};
}
