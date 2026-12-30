import { allowedPost, recover, redeem, signOut } from "@/lib/careers/access";
import { notify } from "@/lib/careers/mail";
export async function POST(req: Request) {
  if (!allowedPost(req)) return new Response(null, { status: 403 });
  const data = await req.json().catch(() => null);
  if (data?.action === "out") {
    await signOut();
    return Response.json({ ok: true });
  }
  if (data?.action === "verify") {
    if (typeof data.code !== "string" || !(await redeem(data.code)))
      return Response.json(
        {
          error:
            "This link expired or has already been used. Request another below.",
        },
        { status: 401 }
      );
  } else {
    if (
      typeof data?.email !== "string" ||
      data.email.length > 254 ||
      !/^\S+@\S+\.\S+$/.test(data.email.trim())
    )
      return Response.json(
        { error: "Check your email address." },
        { status: 400 }
      );
    await recover(
      data.email.trim().toLowerCase(),
      typeof data.reference === "string"
        ? data.reference.trim().slice(0, 128)
        : ""
    );
    notify();
  }
  return Response.json({ ok: true });
}
