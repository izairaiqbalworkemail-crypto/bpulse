import { after } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { workspaceClients } from "@/lib/db/schema";
import { sendWorkspaceLink } from "@/lib/email";
import { checkIntakeLimit } from "@/lib/rate-limit";
import { digest, emailAddress, issueLink, jsonBody, limited, sameOrigin } from "@/lib/workspace/security";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null,{status:403});
  const blocked = await limited(request,"sign-in");
  if (blocked) return blocked;
  const body = await jsonBody(request,1024);
  const email = emailAddress(body?.email);
  if (!email) return Response.json({ok:false},{status:400});
  // Keep lookup and delivery timing out of the public response, including throttled addresses.
  after(async () => {
    try {
      if (body?.website || await checkIntakeLimit("login-email:"+digest(email)) !== "ok") return;
      const [client] = await getDb().select({id:workspaceClients.id}).from(workspaceClients)
        .where(eq(workspaceClients.email,email));
      if (client) await sendWorkspaceLink(email,await issueLink(client.id));
    } catch { console.error("[workspace] Could not send access link"); }
  });
  return Response.json({ok:true},{status:202});
}
