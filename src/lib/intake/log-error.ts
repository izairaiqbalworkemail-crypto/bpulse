/**
 * Drizzle appends the full parameter list to a failed-query message, so a raw
 * error carries the visitor's name, email and brief into the log drain. Keep
 * the reason and drop everything from `params:` onward.
 */
export function safeDbError(err: unknown): string {
  const message = err instanceof Error ? err.message : "unknown";
  const cut = message.indexOf("params:");
  return cut === -1 ? message.trim() : message.slice(0, cut).trim();
}