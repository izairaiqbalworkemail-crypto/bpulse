import { notify } from "@/lib/careers/mail";
import { createApplicationData, validate } from "@/lib/careers/intake";
export async function POST(request: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ ok: false, error }, { status });
  if (
    request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    Number(request.headers.get("content-length")) > 16000
  )
    return fail("Check the form and try again.");
  const body = await request.json().catch(() => null);
  if (!body || body.website) return fail("Check the form and try again.");
  const field = (key: string) =>
    typeof body[key] === "string" ? body[key].trim() : "";
  const input = {
    roleId: field("roleId"),
    name: field("name"),
    email: field("email").toLowerCase(),
    link: field("link"),
    detail: field("detail"),
  };
  const error = validate(input);
  if (error) return fail(error);
  try {
    if (!(await createApplicationData(input)))
      return fail(
        "This role is no longer open. Your draft is still here.",
        409
      );
    notify();
    return Response.json({ ok: true });
  } catch {
    return fail(
      "We couldn’t confirm your application. It’s safe to try again.",
      503
    );
  }
}
