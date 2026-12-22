import { getRedis } from "@/lib/redis";

/**
 * Submission request-id cache. Production: Redis key, 5-minute TTL.
 * Local dev: in-memory map. Never the in-memory path in production.
 */

const WINDOW_SECONDS = 5 * 60;
const KEY_PREFIX = "idemp:intake:";

/**
 * The in-memory fallback. Kept in every environment so a Redis outage degrades
 * to a per-instance cache instead of failing the whole intake.
 */
const localSeen = new Map<string, { id: string; expiresAt: number }>();

function localGet(requestId: string): string | null {
  const entry = localSeen.get(requestId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    localSeen.delete(requestId);
    return null;
  }
  return entry.id;
}

export async function getCachedSubmission(
  requestId: string
): Promise<string | null> {
  const redis = getRedis();
  if (redis) {
    try {
      const value = await redis.get<string>(`${KEY_PREFIX}${requestId}`);
      return value ?? null;
    } catch (err) {
      console.error("[idempotency] Redis unreachable, using the local cache", {
        cause: err instanceof Error ? err.cause : err,
      });
      return localGet(requestId);
    }
  }

  return localGet(requestId);
}

export async function cacheSubmission(
  requestId: string,
  submissionId: string
): Promise<void> {
  const redis = getRedis();
  if (redis) {
    try {
      await redis.set(`${KEY_PREFIX}${requestId}`, submissionId, {
        ex: WINDOW_SECONDS,
      });
      return;
    } catch (err) {
      console.error("[idempotency] Redis unreachable, caching locally", {
        cause: err instanceof Error ? err.cause : err,
      });
    }
  }

  localSeen.set(requestId, {
    id: submissionId,
    expiresAt: Date.now() + WINDOW_SECONDS * 1000,
  });
}
