"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/workspace/Icon";
import { searchMailbox } from "@/lib/workspace/mailbox-actions";
import { markNotificationsRead } from "@/lib/platform/client-actions";
import { LocalTime } from "../LocalTime";
import { formatDateTime } from "@/lib/workspace/format";
import s from "../flow.module.css";

export type Entry = {
  id: string;
  href: string;
  title: string;
  detail: string;
  at: string;
  date: string;
  source: string;
  kind: "message" | "review" | "notice";
  unread: boolean;
  action: boolean;
  noticeIds?: string[];
};

export function Inbox({ entries }: { entries: Entry[] }) {
  const [filter, select] = useState("All");
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  useEffect(() => {
    function sync() {
      if (document.visibilityState === "visible") {
        setMatches(null);
        select("All");
        setText("");
        router.refresh();
      }
    }
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [router]);
  const [more, setMore] = useState(false);
  function search(saved: boolean, before?: string) {
    setFailed(false);
    start(async () => {
      const results = await searchMailbox(text, saved, before).catch(
        () => null
      );
      if (!results) {
        setFailed(true);
        return;
      }
      setMore(results.length === 50);
      setMatches([
        ...(before ? (matches ?? []) : []),
        ...results.map((m): Entry => ({
          id: m.id,
          href: "/workspace/requests/" + m.thread + "#msg-" + m.id,
          title: m.reference,
          source: m.sender === "studio" ? "Studio" : "You",
          detail: m.body,
          at: m.date,
          date: formatDateTime(m.date),
          kind: "message",
          action: false,
          unread: false,
        })),
      ]);
    });
  }
  const tabs = ["All", "Needs action", "Unread", "Messages", "Saved"];
  const rows =
    matches ??
    entries.filter((e) =>
      filter === "Needs action"
        ? e.action
        : filter === "Unread"
          ? e.unread
          : filter === "Messages"
            ? e.kind === "message"
            : filter === "All"
    );
  return (
    <div className={s.inbox}>
      <header>
        <div>
          <h1>Inbox</h1>
          <p>Reviews, requests and updates from the studio.</p>
        </div>
        <Link href="/workspace/requests">
          Manage requests <Icon name="arrow" />
        </Link>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (filter !== "Saved") select("Messages");
          search(filter === "Saved");
        }}
      >
        <input
          aria-label="Search message history"
          placeholder="Search message history"
          type="search"
          maxLength={120}
          value={text}
          disabled={pending}
          onChange={(e) => {
            setText(e.target.value);
            setMatches(null);
            setFailed(false);
            if (!e.target.value) select("All");
          }}
        />
        <button disabled={pending || text.trim().length < 2}>Search</button>
      </form>
      <div className={s.tabs} aria-label="Filter inbox" role="group">
        {tabs.map((t) => (
          <button
            key={t}
            disabled={pending}
            aria-pressed={filter === t}
            onClick={() => {
              select(t);
              setMatches(null);
              setFailed(false);
              if (t === "Saved") search(true);
              else setText("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert">
          Couldn’t load messages. Check your connection and try again.
        </p>
      )}
      <div className={s.list} aria-busy={pending}>
        {pending ? (
          <p role="status">Searching…</p>
        ) : rows.length === 0 ? (
          <p role="status">
            {matches
              ? "No matching messages."
              : filter === "Needs action"
                ? "No outstanding reviews or requested replies."
                : filter === "Saved"
                  ? "Save a message in its conversation to find it here."
                  : "Nothing here yet."}
          </p>
        ) : (
          rows.map((row) => (
            <Link
              className={s.line}
              key={row.kind + row.id}
              href={row.href}
              prefetch={false}
              onClick={(e) => {
                if (
                  !row.noticeIds?.length ||
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey
                )
                  return;
                e.preventDefault();
                void markNotificationsRead(row.noticeIds)
                  .catch(() => null)
                  .finally(() => router.push(row.href));
              }}
            >
              <Icon
                name={
                  row.kind === "message"
                    ? "message"
                    : row.kind === "review"
                      ? "delivery"
                      : "bell"
                }
              />
              <span>
                <small>
                  {row.source}
                  {row.unread ? " · Unread" : ""}
                </small>
                <strong>{row.title}</strong>
                {row.detail}
              </span>
              <span>
                {row.action && (
                  <b>{row.kind === "review" ? "Review" : "Reply"}</b>
                )}
                <small>{row.at && <LocalTime value={row.at} />}</small>
              </span>
            </Link>
          ))
        )}
      </div>
      <footer>
        {matches ? (
          more ? (
            <button
              disabled={pending}
              onClick={() => search(filter === "Saved", matches.at(-1)?.id)}
            >
              Load older messages
            </button>
          ) : (
            `${matches.length} matches`
          )
        ) : (
          "Private workspace"
        )}{" "}
        · <Link href="/workspace/notifications">All notifications</Link> ·{" "}
        <Link href="/workspace/account#preferences">Preferences</Link>
      </footer>
    </div>
  );
}
