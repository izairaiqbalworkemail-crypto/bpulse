import { Ratelimit } from "@upstash/ratelimit";
import { getRedis } from "@/lib/redis";

/**
 * Sliding window: 5 requests per minute per IP.
 * Production uses Upstash (shared across invocations).
 * Local dev falls back to an in-memory map — never in production.
 */

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 5;

type Bucket = { count: number; windowStart: number };
/**
 * The in-memory fallback. Kept in every environment: when Redis is unreachable
 * the limiter degrades to a per-instance window rather than throwing, so a
 * legitimate enquiry is never rejected because a third party is down.
 */
const localBuckets = new Map<string, Bucket>();

let limiter: Ratelimit | null | undefined;

function getLimiter(): Ratelimit | null {
  if (limiter !== undefined) return limiter;
  const redis = getRedis();
  if (!redis) {
    limiter = null;
    return null;
  }
  limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(MAX_REQUESTS_PER_WINDOW, "1 m"),
    prefix: "rl:intake",
  });
  return limiter;
}

function localLimit(key: string): boolean {
  const now = Date.now();
  const bucket = localBuckets.get(key);
  if (!bucket || now - bucket.windowStart > WINDOW_MS) {
    localBuckets.set(key, { count: 1, windowStart: now });
    return false;
  }
  bucket.count += 1;
  return bucket.count > MAX_REQUESTS_PER_WINDOW;
}

export async function isRateLimited(key: string): Promise<boolean> {
  const redisLimiter = getLimiter();
  if (redisLimiter) {
    try {
      const { success } = await redisLimiter.limit(key);
      return !success;
    } catch (err) {
      // Fail open to the local window. A dead Redis must not reject enquiries.
      console.error("[rate-limit] Redis unreachable, using the local window", {
        cause: err instanceof Error ? err.cause : err,
      });
      return localLimit(key);
    }
  }

  return localLimit(key);
}
