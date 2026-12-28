import { NextResponse } from "next/server";
import { cookieName, cookieOptions, jsonBody, limited, redeem, sameOrigin } from "@/lib/workspace/security";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null,{status:403});
  const blocked = await limited(request,"verify");
  if (blocked) return blocked;
  try {
    const body = await jsonBody(request,512);
    const session = await redeem(body?.token);
    if (!session) return NextResponse.json({ok:false},{status:400});
    const response = NextResponse.json({ok:true});
    response.cookies.set(cookieName,session,cookieOptions);
    return response;
  } catch { return NextResponse.json({ok:false},{status:503}); }
}
