import { NextResponse } from "next/server";
import { cookieName, cookieOptions, logout, sameOrigin, workspaceOrigin } from "@/lib/workspace/security";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null,{status:403});
  await logout();
  const response = NextResponse.redirect(workspaceOrigin()+"/workspace",303);
  response.cookies.set(cookieName,"",{...cookieOptions,maxAge:0});
  return response;
}
