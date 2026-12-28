import { NextResponse } from "next/server";
import { sendStudioMagicLinkEmail } from "@/lib/email";
import {
  createMagicLinkToken,
  isAllowedStudioEmail,
  normalizeEmail,
} from "@/lib/security/studio-auth";
import { after } from "next/server";
import {
  jsonBody,
  limited,
  sameOrigin,
  workspaceOrigin,
} from "@/lib/workspace/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const blocked = await limited(request, "staff-sign-in");
  if (blocked) return blocked;
  const body = await jsonBody(request, 2048);
  if (typeof body?.email !== "string")
    return new Response(null, { status: 400 });
  const email = normalizeEmail(body.email);
  const route =
    typeof body.redirectTo === "string" ? body.redirectTo : "/admin";
  after(async () => {
    if (!isAllowedStudioEmail(email)) return;
    const token = createMagicLinkToken(email, route);
    if (!token) return;
    try {
      await sendStudioMagicLinkEmail({
        email,
        link: workspaceOrigin() + "/admin/login?verify=1#" + token,
      });
    } catch {
      console.error("[studio-auth] Sign-in email unavailable");
    }
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}
