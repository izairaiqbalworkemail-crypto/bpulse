import {cache} from "react";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { brand } from "@/config/brand";
import { getDb } from "@/lib/db";
import { workspaceClients, workspaceLinks, workspaceSessions } from "@/lib/db/schema";
import { checkIntakeLimit } from "@/lib/rate-limit";
import { extractClientIp, normalizeEmail } from "@/lib/security/studio-auth";

const production = process.env.NODE_ENV === "production";
export const cookieName = production ? "__Host-pulse-client" : "pulse-client-dev";
export const cookieOptions = {
  httpOnly: true, secure: production, sameSite: "lax", path: "/", maxAge: 7 * 86400,
} as const;
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const opaque = () => randomBytes(32).toString("hex");
const valid = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

export function emailAddress(input: unknown) {
  if (typeof input !== "string") return null;
  const email = normalizeEmail(input);
  const [local] = email.split("@");
  return email.length <= 254 && local.length <= 64 && !email.includes("..") &&
    !local.startsWith(".") && !local.endsWith(".") &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(email)
    ? email : null;
}

export function workspaceOrigin() {
  // Never build a sign-in URL from a caller-controlled Host or Referer.
  if (process.env.VERCEL_ENV === "preview" && /^[a-z0-9-]+\.vercel\.app$/.test(process.env.VERCEL_URL || "")) {
    return "https://" + process.env.VERCEL_URL;
  }
  return production ? brand.url : "http://localhost:" + (process.env.PORT || "3000");
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin === workspaceOrigin() || (!production && origin === new URL(request.url).origin);
}

export async function limited(request: Request, scope: string) {
  const verdict = await checkIntakeLimit(scope + ":" + extractClientIp(request.headers));
  if (verdict === "ok") return null;
  return Response.json({ok:false,error:"Please try again shortly."}, {status: verdict === "limited" ? 429 : 503});
}

export async function jsonBody(request: Request, maxBytes = 32768) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json") ||
      Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  try {
    const chunks = [];
    let size = 0;
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return body && typeof body === "object" && !Array.isArray(body) ? body as Record<string,unknown> : null;
  } catch { return null; }
}

export async function issueLink(clientId: string) {
  const token = opaque();
  await getDb().transaction(async tx => {
    await tx.delete(workspaceLinks).where(lt(workspaceLinks.expiresAt,sql`now()`));
    await tx.delete(workspaceSessions).where(lt(workspaceSessions.expiresAt,sql`now()`));
    await tx.insert(workspaceLinks).values({clientId,digest:digest(token),expiresAt:sql`now() + interval '15 minutes'`});
  });
  return workspaceOrigin() + "/workspace/verify#" + token;
}

export async function redeem(value: unknown) {
  if (!valid(value)) return null;
  return getDb().transaction(async tx => {
    // Deleting and creating the session in the same transaction makes a race single-use.
    const [link] = await tx.delete(workspaceLinks).where(and(
      eq(workspaceLinks.digest,digest(value)),gt(workspaceLinks.expiresAt,sql`now()`),
    )).returning({clientId:workspaceLinks.clientId});
    if (!link) return null;
    await tx.update(workspaceClients).set({verifiedAt:sql`coalesce(verified_at,now())`})
      .where(eq(workspaceClients.id,link.clientId));
    const session = opaque();
    await tx.insert(workspaceSessions).values({
      clientId:link.clientId,digest:digest(session),expiresAt:sql`now() + interval '7 days'`,
    });
    return session;
  });
}

export const currentClient=cache(async function currentClient() {
  const value = (await cookies()).get(cookieName)?.value;
  if (!valid(value)) return null;
  const [client] = await getDb().select({id:workspaceClients.id,email:workspaceClients.email,displayName:workspaceClients.displayName})
    .from(workspaceSessions).innerJoin(workspaceClients,eq(workspaceSessions.clientId,workspaceClients.id))
    .where(and(eq(workspaceSessions.digest,digest(value)),gt(workspaceSessions.expiresAt,sql`now()`),
      sql`${workspaceClients.verifiedAt} is not null`));
  return client ?? null;
});

export async function logout() {
  const value = (await cookies()).get(cookieName)?.value;
  if (valid(value)) await getDb().delete(workspaceSessions).where(eq(workspaceSessions.digest,digest(value)));
}
