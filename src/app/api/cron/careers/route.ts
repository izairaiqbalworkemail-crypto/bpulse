import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { drainMail } from "@/lib/careers/mail";
export async function GET(request: Request) {
  if (
    !process.env.CRON_SECRET ||
    request.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  await getDb().execute(
    sql`delete from career_sessions where digest in (select digest from career_sessions where expires_at<now() limit 500)`
  );
  return Response.json({ processed: await drainMail() });
}
