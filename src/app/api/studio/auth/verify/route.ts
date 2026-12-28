import { NextResponse } from "next/server";
import {
  createSessionToken,
  studioNotFound,
  studioSessionCookie,
} from "@/lib/security/studio-auth";
import { redeemStaffLink } from "@/lib/security/studio-link";
import { jsonBody, sameOrigin } from "@/lib/workspace/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return studioNotFound();
  const body = await jsonBody(request, 4096);
  if (typeof body?.token !== "string") return studioNotFound();
  try {
    const verified = await redeemStaffLink(body.token);
    if (!verified) return studioNotFound();
    const sessionToken = createSessionToken(verified.email);
    if (!sessionToken) return studioNotFound();
    const response = NextResponse.json(
      { redirectTo: verified.redirectTo },
      {
        headers: { "Cache-Control": "private, no-store" },
      }
    );
    const cookie = studioSessionCookie();
    response.cookies.set(cookie.name, sessionToken, cookie.options);
    return response;
  } catch {
    return new Response(null, { status: 503 });
  }
}
