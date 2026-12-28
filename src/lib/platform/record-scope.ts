import { sql, type SQLWrapper } from "drizzle-orm";

/** Reserved addresses are fixtures, never leads. Keep their history in place.
 * Local integration runs and the isolated loopback preview use these addresses. */
export function customerAddress(column: SQLWrapper) {
  const local =
    process.env.NODE_ENV !== "production" ||
    (!process.env.VERCEL &&
      /^postgres(?:ql)?:\/\/(?:[^/]*@)?(?:localhost|127\.0\.0\.1|\[::1\])[:/]/.test(
        process.env.DATABASE_URL ?? ""
      ));
  return local
    ? sql`true`
    : sql`coalesce(lower(trim(${column})), '') !~ '([.]test|@example[.](com|net|org))$'`;
}
