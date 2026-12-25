/**
 * Where an enquiry came from, read at intake.
 *
 * The browser writes one first-party cookie on first load (see
 * `src/components/analytics/Attribution.tsx`). The intake route reads it so a
 * stored brief carries the page that produced it and the host the visitor came
 * from, without every form having to post that context.
 *
 * Only a path and a host are stored. No query string, no IP, no user agent.
 */
export type Attribution = {
  landing: string | null;
  host: string | null;
  campaign: string | null;
};

const COOKIE = "bp_ref";
const PATH = /^\/[A-Za-z0-9/_#?=&.%-]{0,199}$/;
const HOST = /^[a-z0-9.-]{1,200}$/i;

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function readAttribution(request: Request, campaign?: unknown): Attribution {
  const raw = readCookie(request, COOKIE);
  let landing: string | null = null;
  let host: string | null = null;

  if (raw) {
    try {
      const parsed = JSON.parse(decodeURIComponent(raw)) as { landing?: unknown; host?: unknown };
      if (typeof parsed.landing === "string" && PATH.test(parsed.landing)) landing = parsed.landing;
      if (typeof parsed.host === "string" && HOST.test(parsed.host)) host = parsed.host;
    } catch {
      // A malformed cookie is ignored, never trusted.
    }
  }

  return {
    landing,
    host,
    campaign: typeof campaign === "string" && campaign ? campaign.slice(0, 120) : null,
  };
}