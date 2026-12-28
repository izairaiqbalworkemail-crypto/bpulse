import {permittedThread} from "@/lib/workspace/thread-access";
import { after } from "next/server";
import { and, eq } from "drizzle-orm";

import { brand } from "@/config/brand";
import { getDb } from "@/lib/db";
import { submissions } from "@/lib/db/schema";
import { sendClientMessageNotification } from "@/lib/email";
import { env } from "@/lib/env";
import { reference } from "@/lib/workspace/projection";
import { appendClientMessage, setMessageDelivery } from "@/lib/workspace/conversation";
import { currentClient, jsonBody, limited, sameOrigin } from "@/lib/workspace/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Store a client message on their own request.
 *
 * Ownership is derived from the session, never the body. The message id is the
 * idempotency key, so a retry cannot store a second copy. The save is answered
 * before the staff email is attempted: a mail failure never loses the message.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });

  const client = await currentClient();
  if (!client) {
    return Response.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const blocked = await limited(request, "workspace-message");
  if (blocked) return blocked;

  const body = await jsonBody(request, 16384);
  const submissionId = typeof body?.submissionId === "string" ? body.submissionId : "";
  const messageId = typeof body?.messageId === "string" ? body.messageId : "";
  const text = typeof body?.body === "string" ? body.body.trim() : "";

  const replyTo = body?.replyTo;
  if(replyTo != null && (typeof replyTo !== "string" || !UUID.test(replyTo))) return new Response(null,{status:400});
  if (!UUID.test(submissionId) || !UUID.test(messageId)) {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  if (text.length < 2 || text.length > 4000) {
    return Response.json(
      { ok: false, error: "Write between 2 and 4000 characters." },
      { status: 400 },
    );
  }

  const [row] = await getDb()
    .select({ id: submissions.id, type: submissions.type })
    .from(submissions)
    .where(and(eq(submissions.id, submissionId), eq(submissions.clientId, client.id),permittedThread(client.id,submissions.id)))
    .limit(1);
  if (!row) {
    return Response.json({ ok: false, error: "Request not found." }, { status: 404 });
  }

  const result = await appendClientMessage({
    id: messageId, replyTo: typeof replyTo==="string" ? replyTo : null,
    submissionId,
    clientId: client.id,
    author: client.email,
    body: text,
  });
  if (!result) {
    return Response.json({ ok: false, error: "Could not save your message." }, { status: 503 });
  }

  if (result.state === "created") {
    after(async () => {
      try {
        await sendClientMessageNotification({
          to: env.FOUNDER_EMAIL,
          reference: reference(submissionId),
          clientEmail: client.email,
          requestType: row.type,
          adminUrl: brand.url + "/admin/conversations/" + submissionId,
        });
        await setMessageDelivery(result.message.id, "sent");
      } catch {
        await setMessageDelivery(result.message.id, "failed");
        console.error("[workspace-message] staff notification failed");
      }
    });
  }

  return Response.json({
    ok: true,
    message: result.message,
    duplicate: result.state === "existing",
  });
}
