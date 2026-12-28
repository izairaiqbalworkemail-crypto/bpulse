import { createHmac } from "node:crypto";

const path = "/api/integrations/v1/enquiries";
const statusVocabulary = ["active", "paused", "completed", "archived"];
const slugPattern = /^[a-z0-9-]{1,64}$/;

/** Kept could not be reached, timed out, or returned an unusable envelope. */
export class KeptUnavailable extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "KeptUnavailable";
  }
}

/** Kept answered, but refused the request (401/409). Retrying the same body will not help. */
export class KeptRejected extends Error {
  constructor(message: string) {
    super(message);
    this.name = "KeptRejected";
  }
}

export type KeptEnquiry = {
  status: string | null;
  /** Approved public representative slug, never a name. */
  representative: string | null;
};

/**
 * Ask Kept for the approved projection of a set of enquiries. Throws on any
 * failure; callers decide whether that is retryable. Never returns project
 * names, tasks, messages, owner ids or evidence.
 *
 * The client and event ids come exclusively from an authenticated database
 * query, never from a request body.
 */
export async function fetchKeptEnquiries(
  client: { id: string; email: string },
  ids: string[],
): Promise<Map<string, KeptEnquiry>> {
  const result = new Map<string, KeptEnquiry>();
  if (!ids.length) return result;

  const key = process.env.KEPT_INTEGRATION_KEY;
  const secret = process.env.KEPT_INTEGRATION_SECRET;
  const origin = process.env.KEPT_ORIGIN;
  if (!key || !secret || secret.length < 32 || !origin) {
    throw new KeptUnavailable("integration not configured");
  }

  const url = new URL(path, origin);
  const local =
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1"].includes(url.hostname);
  if (!local && url.protocol !== "https:") {
    throw new KeptUnavailable("insecure origin");
  }

  const body = JSON.stringify({ subjectId: client.id, email: client.email, enquiryIds: ids });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", secret)
    .update(["POST", path, key, timestamp, body].join("\n"))
    .digest("hex");

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      body,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
      headers: {
        "content-type": "application/json",
        "x-integration": key,
        "x-timestamp": timestamp,
        "x-signature": signature,
      },
    });
  } catch (cause) {
    throw new KeptUnavailable("request failed", { cause });
  }

  if (response.status === 401 || response.status === 409) {
    throw new KeptRejected("http " + response.status);
  }
  if (!response.ok) {
    throw new KeptUnavailable("http " + response.status);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch (cause) {
    throw new KeptUnavailable("invalid json", { cause });
  }
  const envelope = data as { subjectId?: unknown; enquiries?: unknown };
  if (envelope?.subjectId !== client.id || !Array.isArray(envelope.enquiries)) {
    throw new KeptUnavailable("invalid envelope");
  }

  for (const entry of envelope.enquiries as Array<{ id?: unknown; status?: unknown; representative?: unknown }>) {
    if (typeof entry?.id !== "string" || !ids.includes(entry.id)) continue;
    const representative =
      typeof entry.representative === "string" && slugPattern.test(entry.representative)
        ? entry.representative
        : null;
    result.set(entry.id, {
      status: statusVocabulary.includes(entry.status as string) ? (entry.status as string) : null,
      representative,
    });
  }
  return result;
}
