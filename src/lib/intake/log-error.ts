/** Driver messages, SQL literals and bound parameters may contain private data. */
export function safeDbError(err: unknown): string {
  if (!(err instanceof Error)) return "unknown";
  if (/^failed query:/i.test(err.message)) return "Failed query";
  if (/connection refused|ECONNREFUSED/i.test(err.message)) return "connection refused";
  if (/timeout|timed out/i.test(err.message)) return "timeout";
  return "database unavailable";
}
