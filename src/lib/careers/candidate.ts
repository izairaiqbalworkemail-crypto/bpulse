import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { queue, notify } from "./mail";
import { allowedPost, candidateSession } from "./access";
import { ensure, record, latestDiagnostic, locked, Invalid } from "./records";
import { validatePayload, type DiagnosticPayloadInput } from "./store";

export function reportShape(value: unknown): value is DiagnosticPayloadInput {
  if (!value || typeof value !== "object") return false;
  const v = value as DiagnosticPayloadInput;
  const valid = (s: unknown) => typeof s === "string" && s.length <= 6000;
  return (
    [v.read, v.whatItTakes, v.limits].every(valid) &&
    Array.isArray(v.findings) &&
    v.findings.length >= 3 &&
    v.findings.length <= 5 &&
    v.findings.every(
      (item) =>
        item &&
        [item.observed, item.consequence, item.closing, item.evidence].every(
          valid
        )
    )
  );
}
export async function candidateAction(
  req: Request,
  mode?: "submit" | "autosave"
) {
  if (!allowedPost(req)) return new Response(null, { status: 403 });
  const id = await candidateSession();
  if (!id)
    return Response.json(
      { error: "Your session has expired. Request a new link to continue." },
      { status: 401 }
    );
  const input = await req.json().catch(() => null);
  if (!input || input.id !== id || JSON.stringify(input).length > 100000)
    return Response.json(
      { error: "Refresh this page and check the form." },
      { status: 400 }
    );
  const action = mode || input.action;
  try {
    await getDb().transaction(async (tx) => {
      const a = await locked(tx, id);
      ensure(a && a.state !== "erased");
      if (action === "acknowledge") {
        ensure(
          a.state === "accepted" && a.onboarding && !a.onboarding.acknowledged
        );
        await tx.execute(
          sql`update applications set onboarding=onboarding||jsonb_build_object('acknowledged',now()) where id=${id}`
        );
        return record(
          tx,
          id,
          a.gate,
          "candidate",
          "onboarding reviewed",
          "",
          true
        );
      }
      if (action === "privacy") {
        ensure(["correction", "deletion"].includes(input.request));
        await tx.execute(
          sql`update applications set privacy_request=${input.request} where id=${id}`
        );
        return record(tx, id, a.gate, "candidate", "privacy." + input.request);
      }
      if (action === "withdraw") {
        ensure(
          ["offered", "active"].includes(a.state) &&
            a.gate !== "4" &&
            input.confirm === "yes"
        );
        await tx.execute(
          sql`update applications set state='withdrawn' where id=${id}`
        );
        await record(tx, id, a.gate, "candidate", "withdrawn", "", true);
        return queue(
          tx,
          id,
          "withdraw",
          "You’ve withdrawn your application. Thank you for the time you spent with us. Contact hr@bpulse.dev with any outstanding payment questions."
        );
      }
      if (action === "accept") {
        ensure(a.state === "offered" && a.offer && input.confirm === "yes");
        await tx.execute(
          sql`update applications set state='accepted',offer=offer||jsonb_build_object('accepted',now()) where id=${id}`
        );
        await record(tx, id, a.gate, "candidate", "offer accepted", "", true);
        return queue(
          tx,
          id,
          "accepted",
          "Thank you for accepting. Your onboarding owner will share the arrangements here. Wait for those instructions before starting work."
        );
      }
      ensure(a.state === "active");
      if (action === "sample") {
        ensure(
          a.gate === "2" &&
            a.sample &&
            !a.sample.work &&
            typeof input.work === "string" &&
            input.work.trim() &&
            input.work.length <= 12000
        );
        await tx.execute(
          sql`update applications set sample=sample||jsonb_build_object('work',${input.work.trim()}::text) where id=${id}`
        );
        await record(tx, id, a.gate, "candidate", "sample submitted", "", true);
        return queue(
          tx,
          id,
          "submitted",
          "We’ve received your sample. The agreed payment applies whatever the decision."
        );
      }
      const d = await latestDiagnostic(id, tx);
      ensure(a.gate === "0" && d && !d.submitted_at);
      if (action === "start") {
        ensure(!d.opened_at);
        await tx.execute(
          sql`update diagnostics set opened_at=now(),due_at=now()+interval '48 hours' where id=${d.id}`
        );
        return record(tx, id, "0", "candidate", "diagnostic started", "", true);
      }
      ensure(
        mode && d.due_at && Date.parse(d.due_at) > Date.now(),
        "This assessment window is closed. Contact hr@bpulse.dev for help."
      );
      ensure(
        reportShape(input.report),
        "Check all sections of the report and use 3 to 5 findings."
      );
      if (mode === "submit") {
        const error = validatePayload(input.report);
        ensure(!error, error ?? "");
      }
      const json = JSON.stringify(input.report);
      const [saved] =
        await tx.execute(sql`update diagnostics set draft=${json}::jsonb,
 payload=case when ${mode === "submit"} then ${json}::jsonb else payload end,
 submitted_at=case when ${mode === "submit"} then now() else null end
 where id=${d.id} and submitted_at is null and due_at>now() returning id`);
      ensure(saved);
      if (mode === "submit") {
        await record(
          tx,
          id,
          "0",
          "candidate",
          "diagnostic submitted",
          "",
          true
        );
        await queue(
          tx,
          id,
          "submitted",
          "Thank you for the report. It’s ready for a human reviewer. You can read your submission below."
        );
      }
    });
    if (mode !== "autosave") notify();
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Invalid
            ? e.message
            : "We couldn’t save this. Please try again.",
      },
      { status: e instanceof Invalid ? 409 : 503 }
    );
  }
}
