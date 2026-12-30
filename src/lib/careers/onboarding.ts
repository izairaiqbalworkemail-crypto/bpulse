import { sql } from "drizzle-orm";
import { ensure, record, type Application } from "./records";
import { queue } from "./mail";
import type { Transaction } from "./intake";

export const planFields = {
  welcome: "Welcome from your manager",
  team: "People to meet",
  handbook: "Handbook and engineering principles",
  security: "Security orientation",
  arrangements: "Approved working arrangements",
  documents: "Administrative next steps",
  tools: "Tool access and approvers",
  learning: "Role-specific reading",
  assignment: "First assignment in Kept",
  week: "First-week checklist",
  day30: "First 30 days",
  day60: "By day 60",
  day90: "By day 90",
};
export async function publishPlan(
  tx: Transaction,
  a: Application,
  actor: string,
  values: Record<string, unknown>
) {
  ensure(
    a.state === "accepted" &&
      a.offer?.accepted &&
      a.gate === "3" &&
      !a.onboarding
  );
  const plan: Record<string, string> = {};
  for (const key of Object.keys(planFields)) {
    const value = values[key];
    ensure(
      typeof value === "string" && value.trim() && value.length <= 1800,
      "Complete each section of the plan."
    );
    plan[key] = value.trim();
  }
  await tx.execute(
    sql`update applications set onboarding=${JSON.stringify(plan)}::jsonb where id=${a.id}`
  );
  await record(tx, a.id, a.gate, actor, "onboarding published", "", true);
  await queue(
    tx,
    a.id,
    "onboarding",
    "Your onboarding plan is ready. Review the first week with " +
      a.offer.owner +
      " before requesting access."
  );
}
export async function beginSupervision(
  tx: Transaction,
  a: Application,
  actor: string
) {
  ensure(
    a.gate === "3" &&
      a.state === "accepted" &&
      a.offer?.accepted &&
      a.onboarding &&
      a.offer.start <= new Date().toISOString().slice(0, 10),
    "The agreement must be accepted and the start date reached."
  );
  await tx.execute(sql`update applications set gate='4' where id=${a.id}`);
  await record(
    tx,
    a.id,
    "4",
    actor,
    "advanced",
    "Owner confirmed pay, engagement, scope and workload.",
    true
  );
  await queue(
    tx,
    a.id,
    "message",
    "Your supervised 90-day period has started. Check in with " +
      a.offer.owner +
      " before accessing any client system."
  );
}
