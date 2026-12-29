// Live workspace subscription. Events are hints: the caller re-fetches
// authorized content. Last-Event-ID is sent automatically on reconnect.

export async function postWorkspaceVisit(): Promise<void> {
  await fetch("/api/v1/workspace/visit", { method: "POST", credentials: "include" });
}

export type WorkspaceEvent = {
  seq?: number;
  type: string;
  org?: string;
  project?: string;
  conversation?: string;
  resource_type?: string;
  resource?: string;
};

export function subscribeWorkspace(
  onEvent: (event: WorkspaceEvent) => void,
  options: { org?: string; studio?: boolean; conversation?: string } = {},
): () => void {
  const params = new URLSearchParams();
  if (options.org) params.set("org", options.org);
  if (options.studio) params.set("scope", "studio");
  if (options.conversation) params.set("conversation", options.conversation);
  const suffix = params.size > 0 ? `?${params.toString()}` : "";
  const source = new EventSource(`/api/v1/events${suffix}`, { withCredentials: true });

  const seen = new Set<string>();
  const handle = (raw: MessageEvent<string>) => {
    try {
      const event = JSON.parse(raw.data) as WorkspaceEvent;
      const key = `${event.seq ?? ""}:${event.type}:${event.resource ?? event.conversation ?? ""}`;
      if (seen.has(key)) return;
      seen.add(key);
      if (seen.size > 500) seen.clear();
      onEvent(event);
      window.dispatchEvent(new CustomEvent("bpulse:workspace", { detail: event }));
    } catch {
      // A malformed hint is ignored; the next authorized read is the truth.
    }
  };

  source.addEventListener("workspace", handle as EventListener);
  source.addEventListener("message", handle as EventListener);
  return () => source.close();
}

export async function fetchDevMail(email: string): Promise<{ messages: { text?: string; subject?: string }[] }> {
  const response = await fetch(`/api/v1/dev/mail?email=${encodeURIComponent(email)}`, { credentials: "include" });
  if (!response.ok) return { messages: [] };
  return response.json() as Promise<{ messages: { text?: string; subject?: string }[] }>;
}

export function tokenFromMail(text: string | undefined): string {
  if (!text) return "";
  const match = text.match(/token=([A-Za-z0-9_\-.]+)/);
  return match?.[1] ?? "";
}
