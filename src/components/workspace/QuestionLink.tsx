"use client";

import Link from "next/link";
import { Icon } from "./Icon";
import styles from "@/app/workspace/workspace.module.css";

export function QuestionLink({
  thread,
  context,
  label,
}: {
  thread: string | null;
  context: string;
  label: string;
}) {
  return (
    <Link
      className={styles.question}
      href={thread ? `/workspace/requests/${thread}#message` : "/contact"}
      onClick={() => {
        // Do not put client work or version titles in URLs or server logs.
        if (thread)
          try {
            sessionStorage.setItem(
              "question:" + thread,
              JSON.stringify({ topic: context, expires: Date.now() + 60000 })
            );
          } catch {
            /* The thread is usable when browser storage is disabled. */
          }
      }}
    >
      <Icon name="message" />
      {thread ? label : "Contact the studio"}
    </Link>
  );
}
