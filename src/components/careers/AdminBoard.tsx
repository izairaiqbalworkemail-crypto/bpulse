import { Plan } from "@/components/careers/Plan";
import { sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import {
  readApplication,
  date,
  latestDiagnostic,
  states,
  stageNames,
} from "@/lib/careers/records";
import { diagnosticRubric } from "@/lib/careers/store";
import { team } from "@/lib/careers/staff";
import { safeLink } from "@/lib/careers/intake";
import { Action } from "./Action";
import { Report } from "./Report";
import s from "./talent.module.css";

function Rubric() {
  return (
    <>
      {diagnosticRubric.map((c) => (
        <label key={c.key}>
          {c.label} <span>{c.looksLike}</span>
          <select name={c.key} required defaultValue="">
            <option disabled value="">
              Score
            </option>
            {[0, 1, 2, 3].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      ))}
      <label>
        Private rationale
        <textarea name="note" required />
      </label>
    </>
  );
}
export async function Reviews({ email }: { email: string }) {
  const rows = await getDb().execute<{
    id: string;
    title: string;
    work: string;
  }>(
    sql`select v.id,r.title,a.sample->>'blind' work from career_reviews v join applications a on a.id=v.application_id join roles r on r.id=a.role_id where v.reviewer=${email} and v.submitted_at is null and a.state='active' and a.gate='3' order by v.id limit 20`
  );
  return (
    <div className={s.private}>
      <p className={s.kicker}>Independent review</p>
      <h1>Paid samples</h1>
      {!rows.length && <p>No outstanding reviews.</p>}
      {rows.map((r) => (
        <section key={r.id}>
          <h2>{r.title}</h2>
          <p>{r.work}</p>
          <Action
            id={r.id}
            action="review"
            endpoint="admin/manage"
            label="File independent review"
            confirm
          >
            <Rubric />
            <label>
              Decision
              <select name="decision" defaultValue="" required>
                <option value="" disabled>
                  Choose
                </option>
                <option value="approve">Approve</option>
                <option value="decline">Decline</option>
              </select>
            </label>
          </Action>
        </section>
      ))}
    </div>
  );
}
export async function AdminBoard({
  id,
  owner,
}: {
  id: string;
  owner: boolean;
}) {
  const a = await readApplication(id);
  if (!a || a.state === "erased") notFound();
  const [d, messages, history, reviews] = await Promise.all([
    latestDiagnostic(id),
    getDb().execute<{ body: string; state: string; created_at: string }>(
      sql`select m.body,coalesce(t.outcome,m.state) state,m.created_at from career_messages m left join transactional_mail t on t.provider_id=m.provider_id where application_id=${id} order by created_at desc limit 40`
    ),
    getDb().execute<{
      outcome: string;
      note_internal: string;
      occurred_at: string;
    }>(
      sql`select outcome,note_internal,occurred_at from gate_events where application_id=${id} order by occurred_at desc limit 50`
    ),
    getDb().execute<{
      reviewer: string;
      decision: string;
      assessment: { note: string; rubric: Record<string, number> };
    }>(
      sql`select reviewer,decision,assessment from career_reviews where application_id=${id}`
    ),
  ]);
  const active = a.state === "active",
    g = Number(a.gate);
  const control = { id, endpoint: "admin/manage" };
  const note = (
    <label>
      Decision and evidence
      <textarea required name="note" />
    </label>
  );
  return (
    <div className={s.private}>
      <div className={s.inline}>
        <a className={s.text} href="/studio/careers">
          ← Candidates
        </a>
        <span>{states[a.state] || stageNames[g]}</span>
      </div>
      <h1>{a.name}</h1>
      <p>
        {a.title} · {a.email}
        <br />
        {date(a.submitted_at)} · {a.id}
      </p>
      <section>
        <h2>Application</h2>
        <p>{a.introduction || "No introduction on file."}</p>
        {a.portfolio && safeLink(a.portfolio) && (
          <a
            className={s.text}
            href={a.portfolio}
            target="_blank"
            rel="noreferrer"
          >
            Submitted link ↗
          </a>
        )}
        {active && (
          <details>
            <summary>{a.assignee || "Assign a recruiter"}</summary>
            <Action
              {...control}
              action="assign"
              label="Assign candidate"
              confirm
            >
              <label>
                Recruiter
                <select name="assignee">
                  {team().recruiters.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
            </Action>
          </details>
        )}
      </section>
      {d?.payload && (
        <details>
          <summary>Submitted diagnostic</summary>
          <Report report={d.payload} />
          {d.scores && (
            <p>
              {Object.entries(d.scores)
                .map(([k, v]) => k + " " + v)
                .join(" · ")}
            </p>
          )}
        </details>
      )}
      {active && g === 0 && (
        <section>
          <h2>Written diagnostic</h2>
          {!d ? (
            <Action {...control} action="invite" label="Invite to diagnostic" />
          ) : !d.submitted_at ? (
            <>
              <p>
                {d.due_at
                  ? "Due " + date(d.due_at)
                  : "Invited · window hasn’t started"}
              </p>
              <Action {...control} action="reminder" label="Send reminder" />
            </>
          ) : !d.scores ? (
            <Action {...control} action="score" label="Save diagnostic review">
              <Rubric />
            </Action>
          ) : (
            <Action
              {...control}
              action="advance"
              label="Advance to interview"
              confirm
            >
              <input hidden name="nextGate" value="1" readOnly />
              {note}
            </Action>
          )}
        </section>
      )}
      {active && g === 1 && (
        <section>
          <h2>Technical interview</h2>
          {a.interview_at && <p>Scheduled · {date(a.interview_at)}</p>}
          <Action
            {...control}
            action="interview"
            label={
              a.interview_at ? "Reschedule interview" : "Schedule interview"
            }
          >
            <label>
              Interview time in UTC
              <input type="datetime-local" name="when" required />
            </label>
            <label>
              Arrangements for candidate
              <textarea name="message" required />
            </label>
          </Action>
          {owner && a.interview_at && (
            <details>
              <summary>After the interview</summary>
              <Action
                {...control}
                action="advance"
                label="Invite to paid sample"
                confirm
              >
                <input hidden name="nextGate" value="2" readOnly />
                {note}
                <label>
                  Approved fee and currency
                  <input name="fee" required />
                </label>
                <label>
                  Sanitized scope and approved repository instructions
                  <textarea name="brief" required />
                </label>
                <p>
                  Confirm that the interview took place, the fee was agreed and
                  the brief contains no client data or credentials.
                </p>
              </Action>
            </details>
          )}
        </section>
      )}
      {a.sample && (
        <section>
          <h2>Paid sample</h2>
          <p>{a.sample.brief}</p>
          <p>{a.sample.work || "Awaiting submission"}</p>
          {owner && (
            <>
              <p>
                Agreed fee · {a.sample.fee} ·{" "}
                {a.sample.payment || "Payment not recorded"}
              </p>
              {a.sample.work && !a.sample.payment && (
                <Action {...control} action="payment" label="Record payment">
                  <label>
                    Payment reference
                    <input required name="reference" />
                  </label>
                </Action>
              )}
              {active && a.sample.work && g === 2 && (
                <Action
                  {...control}
                  action="advance"
                  label="Start independent reviews"
                  confirm
                >
                  <input hidden name="nextGate" value="3" readOnly />
                  {note}
                  <label>
                    Blind copy for both peers
                    <textarea
                      required
                      rows={6}
                      name="blind"
                      maxLength={12000}
                    />
                  </label>
                  <p>
                    Remove identifying details, links and metadata. Include the
                    brief and work for both peers.
                  </p>
                  {["first", "second"].map((key, i) => (
                    <label key={key}>
                      Reviewer {i + 1}
                      <select required name={key} defaultValue="">
                        <option disabled value="">
                          Select
                        </option>
                        {team().reviewers.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </Action>
              )}
            </>
          )}
        </section>
      )}
      {g === 3 && (
        <section>
          <h2>Independent review</h2>
          <p>{reviews.filter((r) => r.decision).length} of 2 filed</p>
          {owner &&
            reviews.map((r) => (
              <article key={r.reviewer}>
                <p>
                  {r.reviewer} · {r.decision || "Pending"}
                </p>
                <p>{r.assessment?.note}</p>
              </article>
            ))}
          {owner &&
            active &&
            reviews.length === 2 &&
            reviews.every((r) => r.decision === "approve") && (
              <Action
                {...control}
                action="offer"
                label="Send approved offer"
                confirm
              >
                <label>
                  Approved terms, pay, status, scope and review workload
                  <textarea required name="terms" rows={7} />
                </label>
                <label>
                  Start date
                  <input type="date" required name="start" />
                </label>
                <label>
                  Named onboarding owner
                  <input name="owner" required />
                </label>
                <p>
                  Confirm owner approval. Keep contracts and identity documents
                  in restricted storage.
                </p>
              </Action>
            )}
        </section>
      )}
      {owner && a.offer && (
        <section>
          <h2>Offer</h2>
          <p>{a.offer.terms}</p>
          <p>
            {a.offer.start} · {a.offer.owner}
          </p>
        </section>
      )}
      {owner && <Plan app={a} owner />}
      <details>
        <summary>Communications</summary>
        <Action {...control} action="message" label="Send private update">
          <label>
            Message
            <textarea name="message" required />
          </label>
        </Action>
        {messages.map((m, i) => (
          <article key={i}>
            <small>
              {date(m.created_at)} · {m.state}
            </small>
            <p>{m.body}</p>
          </article>
        ))}
      </details>
      <details>
        <summary>Gate history</summary>
        {history.map((e, i) => (
          <article key={i}>
            <small>{date(e.occurred_at)}</small>
            <p>{e.outcome}</p>
            <p>{e.note_internal}</p>
          </article>
        ))}
      </details>
      {active && g !== 4 && (
        <details>
          <summary>Close this application</summary>
          <Action
            {...control}
            action="reject"
            label="Send decision and close"
            confirm
          >
            <label>
              Individual feedback to candidate
              <textarea required name="message" />
            </label>
          </Action>
        </details>
      )}
      {owner && a.privacy_request && (
        <details>
          <summary>Privacy request · {a.privacy_request}</summary>
          <Action
            {...control}
            action="privacy"
            label="Resolve reviewed request"
            confirm
          >
            <label>
              Reviewed outcome
              <select name="outcome" defaultValue="" required>
                <option value="">Select</option>
                <option value="retained">Retain under approved policy</option>
                {a.privacy_request === "deletion" ? (
                  <option value="deleted">
                    Permanently erase personal application data
                  </option>
                ) : (
                  <option value="corrected">Apply verified correction</option>
                )}
              </select>
            </label>
            {a.privacy_request === "correction" && (
              <>
                <label>
                  Name
                  <input name="name" defaultValue={a.name} />
                </label>
                <label>
                  Introduction
                  <textarea
                    name="introduction"
                    defaultValue={a.introduction || ""}
                  />
                </label>
              </>
            )}
            <p>
              Only resolve after verifying identity, notifying the candidate and
              checking retention obligations. Erasure cannot be undone.
            </p>
          </Action>
        </details>
      )}
    </div>
  );
}
