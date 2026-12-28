"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { acknowledgeMessages } from "@/lib/workspace/read-receipts";

export function ReadReceipts({ audience, submissionId, children, unreadKey }: {
  audience: "staff" | "client";
  submissionId: string;
  children: ReactNode;
  unreadKey: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!root.current || !unreadKey) return;
    let active = true;
    let saving = false;
    let timer: ReturnType<typeof setTimeout>;
    const seen = new Set<string>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || document.visibilityState !== "visible") continue;
        const id = (entry.target as HTMLElement).dataset.unread;
        if (id) seen.add(id);
        observer.unobserve(entry.target);
      }
      if (seen.size && !saving) void save();
    });

    async function save() {
      saving = true;
      const batch = [...seen].slice(0, 100);
      try {
        if (await acknowledgeMessages(audience, submissionId, batch)) {
          for (const id of batch) seen.delete(id);
          if (active && !seen.size) router.refresh();
        }
      } catch {
        // Keep visible IDs queued across transient connection failures.
      } finally {
        saving = false;
        if (active && seen.size) timer = setTimeout(() => void save(), 2000);
      }
    }

    function observe() {
      observer.disconnect();
      if (document.visibilityState === "visible") {
        root.current?.querySelectorAll("[data-unread]").forEach(node => observer.observe(node));
      }
    }
    observe();
    document.addEventListener("visibilitychange", observe);
    return () => {
      active = false;
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", observe);
    };
  }, [audience, submissionId, unreadKey, router]);
  return <div ref={root}>{children}</div>;
}
