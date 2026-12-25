/**
 * Where an enquiry actually lives once intake returns.
 *
 * The client only shows a receipt, and the conversion claim only runs, when at
 * least one durable channel holds the brief. A database row is the primary
 * record; a delivered email is a real fallback because the studio reads that
 * inbox. A local file is not durable on a serverless instance, so it never
 * counts on its own.
 */
export type IntakeStorage = "database" | "email";

export type IntakeOutcome =
  | { ok: true; stored: IntakeStorage }
  | { ok: false; reason: "not-stored" };

export function resolveIntakeOutcome(input: {
  stored: "database" | "local";
  emailed: boolean;
}): IntakeOutcome {
  if (input.stored === "database") return { ok: true, stored: "database" };
  if (input.emailed) return { ok: true, stored: "email" };
  return { ok: false, reason: "not-stored" };
}