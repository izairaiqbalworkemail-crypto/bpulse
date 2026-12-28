"use client";
import { useEffect, useRef, type ReactNode } from "react";
import s from "./Mailbox.module.css";

export function ThreadViewport({
  children,
  lastId,
}: {
  children: ReactNode;
  lastId?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = viewport.current;
    if (!box) return;
    const target =
      location.hash.startsWith("#msg-") &&
      document.getElementById(location.hash.slice(1));
    if (target && box.contains(target)) {
      target.scrollIntoView({ block: "center" });
      return;
    }
    const unread = box.querySelector<HTMLElement>("[data-unread]");
    if (unread)
      box.scrollTop +=
        unread.getBoundingClientRect().top -
        box.getBoundingClientRect().top -
        32;
    else box.scrollTop = box.scrollHeight;
  }, [lastId]);
  return (
    <div
      className={s.viewport}
      tabIndex={0}
      ref={viewport}
      role="region"
      aria-label="Message history"
    >
      {children}
    </div>
  );
}
