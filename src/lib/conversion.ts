import { getRedis } from "@/lib/redis";

/**
 * One conversion per submission, ever.
 *
 * The key is the submission UUID, so a refresh, a second tab or a repeated
 * POST with the same request id cannot fire a second Google Ads conversion.
 * The TTL is long enough to outlive any plausible return visit.
 *
 * Fails closed: if Redis is unavailable the conversion is not counted. An
 * under-count is preferrable to charging for a duplicate.
 */

const TTL_SECONDS = 60 * 60 * 24 * 30;
const PREFIX = "conversion:";

const local = new Set<string>();

export async function claimConversion(id: string): Promise<boolean> {
  const redis = getRedis();
  if (redis) {
    try {
      const result = await redis.set(`${PREFIX}${id}`, "1", {
        nx: true,
        ex: TTL_SECONDS,
      });
      return result === "OK";
    } catch (error) {
      console.error("[conversion] Redis unavailable; conversion not counted", {
        cause: error instanceof Error ? error.cause : null,
      });
      return false;
    }
  }

  if (local.has(id)) return false;
  local.add(id);
  return true;
}