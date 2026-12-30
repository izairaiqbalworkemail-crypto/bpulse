import { publishPlan, beginSupervision } from "./onboarding";
import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  readSessionFromRequest,
  studioNotFound,
} from "@/lib/security/studio-auth";
import { allowedPost } from "./access";
import { queue, notify } from "./mail";
import { team, permissions } from "./staff";
import {
  ensure,
  Invalid,
  record,
  locked,
  latestDiagnostic,
  date,
} from "./records";
import { diagnosticRubric } from "./store";
import type { Transaction } from "./intake";

type User = ReturnType<typeof permissions>;
type Body = Record<string, unknown>;
export function textField(input: Body, key: string, max = 2000) {
  const value = input[key];
  ensure(
    typeof value === "string" && value.trim() && value.length <= max,
    "Please check " + key + "."
  );
  return value.trim();
}
function rubric(input: Body) {
  return Object.fromEntries(
    diagnosticRubric.map(({ key }) => {
      const value = (input.scores as Body | undefined)?.[key] ?? input[key];
      ensure(
        ["0", "1", "2", "3"].includes(String(value)),
        "Complete all six criteria."
      );
      return [key, Number(value)];
    })
  );
}
async function peerReview(tx: Transaction, user: User, input: Body) {
  const ref = textField(input, "id", 64),
    decision = textField(input, "decision");
  ensure(
    input.confirm === "yes" &&
      user.reviewer &&
      ["approve", "decline"].includes(decision)
  );
  const [row] = await tx.execute<{
    id: string;
  }>(sql`select a.id from applications a join career_reviews v on v.application_id=a.id
 where v.id::text=${ref} and v.reviewer=${user.email} and v.submitted_at is null and a.gate='3' and a.state='active' for update of a,v`);
  ensure(row);
  const assessment = JSON.stringify({
    rubric: rubric(input),
    note: textField(input, "note"),
  });
  await tx.execute(
    sql`update career_reviews set decision=${decision},assessment=${assessment}::jsonb,submitted_at=now() where id=${ref}`
  );
  await record(tx, row.id, "3", user.email, "peer.review");
}
async function manage(tx: Transaction, user: User, input: Body) {
  const action = textField(input, "action", 40),
    actor = user.email;
  const field = (k: string, max?: number) => textField(input, k, max);
  const confirm = () =>
    ensure(input.confirm === "yes", "Confirm this action first.");
  if (action === "review") return peerReview(tx, user, input);
  ensure(user.recruiter);
  if (action === "assign") {
    confirm();
    const owner = field("assignee");
    ensure(team().recruiters.includes(owner));
    const ids = field("id", 4096).split(",").sort();
    ensure(ids.length <= 25);
    for (const id of ids) {
      const row = await locked(tx, id);
      ensure(row && row.state === "active");
      await tx.execute(
        sql`update applications set assignee=${owner} where id=${id}`
      );
      await record(tx, id, row.gate, actor, "assign." + owner);
    }
    return;
  }
  const id = field("id", 128);
  const a = await locked(tx, id);
  ensure(a);
  const gate = a.gate;
  const log = (action: string, visible = false, note = "", stage = gate) =>
    record(tx, id, stage, actor, action, note, visible);
  if (action === "onboard" || action === "supervise") {
    ensure(user.owner);
    confirm();
    return action === "onboard"
      ? publishPlan(tx, a, actor, input)
      : beginSupervision(tx, a, actor);
  }
  ensure(a.state !== "erased");
  if (action === "message") {
    await queue(tx, id, "message", field("message"));
    return log(action);
  }
  if (action === "privacy") {
    confirm();
    ensure(user.owner && a.privacy_request);
    const outcome = field("outcome");
    ensure(["retained", "corrected", "deleted"].includes(outcome));
    if (outcome === "deleted") {
      ensure(
        a.privacy_request === "deletion" &&
          ["rejected", "withdrawn"].includes(a.state) &&
          (!a.sample?.work || a.sample.payment),
        "Resolve active agreements and outstanding payments first."
      );
      // Retain the reference and event chronology. Remove the selected applicant's personal content.
      await tx.execute(
        sql`delete from career_sessions where application_id=${id}`
      );
      await tx.execute(
        sql`delete from career_messages where application_id=${id}`
      );
      await tx.execute(
        sql`update submissions set email=null,payload='{}',request_id='erased:'||id::text where request_id='careers-apply:'||${id} or request_id in (select 'careers-diagnostic-submit:'||token from diagnostics where application_id=${id} union all select 'careers-diagnostic-autosave:'||token from diagnostics where application_id=${id})`
      );
      await tx.execute(
        sql`update diagnostics set payload=null,draft=null,reviewer_note=null,token=gen_random_uuid()::text where application_id=${id}`
      );
      await tx.execute(
        sql`update career_reviews set assessment=null where application_id=${id}`
      );
      await tx.execute(
        sql`update gate_events set note_internal='' where application_id=${id}`
      );
      await tx.execute(
        sql`update applications set name='Removed',email='',token=gen_random_uuid()::text,portfolio=null,introduction=null,sample=null,offer=null,onboarding=null,state='erased' where id=${id}`
      );
    } else if (outcome === "corrected") {
      ensure(a.privacy_request === "correction");
      await tx.execute(
        sql`update applications set name=${field("name", 120)},introduction=${field("introduction", 1500)} where id=${id}`
      );
    }
    await tx.execute(
      sql`update applications set privacy_request=null where id=${id}`
    );
    return log("privacy." + outcome);
  }
  if (action === "payment") {
    ensure(user.owner && a.sample?.work && !a.sample.payment);
    await tx.execute(
      sql`update applications set sample=sample||jsonb_build_object('payment',${field("reference", 160)}::text) where id=${id}`
    );
    return log("payment recorded", true);
  }
  ensure(a.state === "active" && gate !== "4");
  if (action === "reject") {
    confirm();
    const reason = field("message");
    await tx.execute(
      sql`update applications set state='rejected' where id=${id}`
    );
    await queue(
      tx,
      id,
      action,
      "Thank you for the time you gave us. We won’t be moving forward with this application. " +
        reason +
        " Any agreed sample fee remains payable."
    );
    return log("application closed", true);
  }
  if (action === "invite") {
    ensure(gate === "0" && !(await latestDiagnostic(id, tx)));
    await tx.execute(
      sql`insert into diagnostics(id,application_id,token,variant) values(${crypto.randomUUID()},${id},${randomBytes(32).toString("hex")},'atlas')`
    );
    await queue(
      tx,
      id,
      action,
      "We’d like to see how you read an unfamiliar product. Open your diagnostic when you’re ready to begin the 48-hour window. For accommodations, contact hr@bpulse.dev before starting."
    );
    return log("diagnostic invited", true);
  }
  if (action === "reminder" || action === "score") {
    const d = await latestDiagnostic(id, tx);
    ensure(gate === "0" && d);
    if (action === "reminder") {
      ensure(
        !d.submitted_at && (!d.due_at || Date.parse(d.due_at) > Date.now())
      );
      await queue(
        tx,
        id,
        action,
        d.due_at
          ? "A reminder that your report is due " + date(d.due_at) + "."
          : "Your diagnostic is ready. The 48-hour window starts when you choose to begin."
      );
      return log(action);
    }
    ensure(d.submitted_at && d.payload && !d.scores);
    await tx.execute(
      sql`update diagnostics set scores=${JSON.stringify(rubric(input))}::jsonb,reviewer_ids=${JSON.stringify([actor])}::jsonb,reviewer_note=${field("note")} where id=${d.id}`
    );
    return log("diagnostic scored");
  }
  if (action === "interview") {
    ensure(gate === "1");
    const at = new Date(field("when", 64) + "Z");
    ensure(
      Number.isFinite(at.valueOf()) && at.valueOf() > Date.now(),
      "Choose a future time in UTC."
    );
    await tx.execute(
      sql`update applications set interview_at=${at.toISOString()} where id=${id}`
    );
    await queue(
      tx,
      id,
      a.interview_at ? "reschedule" : "interview",
      (a.interview_at
        ? "Your new interview time is "
        : "We’d like to speak with you on ") +
        date(at.toISOString()) +
        ". " +
        field("message") +
        " For a different time, contact hr@bpulse.dev."
    );
    return log(
      a.interview_at ? "interview rescheduled" : "interview scheduled",
      true
    );
  }
  if (action === "offer") {
    ensure(user.owner && gate === "3");
    confirm();
    const [count] = await tx.execute(
      sql`select count(*) n from career_reviews where application_id=${id} and decision='approve'`
    );
    ensure(Number(count.n) === 2, "Both independent reviewers must approve.");
    const offer = {
      terms: field("terms", 5000),
      owner: field("owner", 140),
      start: field("start", 10),
    };
    ensure(
      validDay(offer.start) &&
        offer.start >= new Date().toISOString().slice(0, 10)
    );
    await tx.execute(
      sql`update applications set state='offered',offer=${JSON.stringify(offer)}::jsonb where id=${id}`
    );
    await queue(
      tx,
      id,
      action,
      "We’d like you to join us. Review your approved offer above before accepting. Please send questions to hr@bpulse.dev."
    );
    return log("offer made", true);
  }
  ensure(action === "advance");
  confirm();
  const target = String(input.nextGate);
  ensure(
    Number(target) === Number(gate) + 1 && ["1", "2", "3"].includes(target)
  );
  const note = field("note");
  if (target === "1") {
    const d = await latestDiagnostic(id, tx);
    ensure(d?.scores && d.submitted_at);
    await queue(
      tx,
      id,
      "message",
      "We’d like to invite you to a technical interview. We’ll share the time and arrangements here."
    );
  } else if (target === "2") {
    ensure(
      user.owner && a.interview_at && Date.parse(a.interview_at) <= Date.now(),
      "Record the interview and confirm it has taken place."
    );
    const sample = { brief: field("brief", 5000), fee: field("fee", 100) };
    await tx.execute(
      sql`update applications set sample=${JSON.stringify(sample)}::jsonb where id=${id}`
    );
    await queue(
      tx,
      id,
      "sample",
      "We’d like you to complete a paid sample. Read the agreed scope and fee above. We pay for the submitted work regardless of our decision."
    );
  } else {
    ensure(user.owner && a.sample?.work);
    const first = field("first"),
      second = field("second"),
      blind = field("blind", 12000);
    ensure(
      first !== second &&
        [first, second].every(
          (v) => team().reviewers.includes(v) && v !== a.email
        ),
      "Choose two different eligible reviewers."
    );
    ensure(
      !blind.toLowerCase().includes(a.email.toLowerCase()) &&
        !blind.toLowerCase().includes(a.name.toLowerCase()),
      "Remove identifying details."
    );
    await tx.execute(
      sql`update applications set sample=sample||jsonb_build_object('blind',${blind}::text) where id=${id}`
    );
    await tx.execute(
      sql`insert into career_reviews(application_id,reviewer) values(${id},${first}),(${id},${second})`
    );
    await queue(
      tx,
      id,
      "message",
      "Your sample has gone to two independent reviewers. We’ll post the decision here."
    );
  }
  await tx.execute(sql`update applications set gate=${target} where id=${id}`);
  return log("advanced", true, note, target);
}
export function validDay(value: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export async function staffAction(req: Request, fixed?: string) {
  const session = readSessionFromRequest(req);
  if (!session || !allowedPost(req)) return studioNotFound();
  const user = permissions(session.email);
  if (!user.recruiter && !user.reviewer) return studioNotFound();
  const body = await req.json().catch(() => null);
  if (!body || JSON.stringify(body).length > 50000)
    return Response.json({ error: "Check your input." }, { status: 400 });
  try {
    await getDb().transaction((tx) =>
      manage(tx, user, { ...body, action: fixed || body.action })
    );
    notify();
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Invalid
            ? e.message
            : "Couldn’t confirm the change. Refresh before retrying.",
      },
      { status: e instanceof Invalid ? 409 : 503 }
    );
  }
}
