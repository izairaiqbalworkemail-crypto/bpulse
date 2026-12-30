import { reportShape } from "@/lib/careers/candidate";
import Link from "next/link";
import { Plan } from "@/components/careers/Plan";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { candidateSession } from "@/lib/careers/access";
import {
  date,
  latestDiagnostic,
  readApplication,
  stageNames,
  states,
} from "@/lib/careers/records";
import { diagnosticScenarios } from "@/lib/careers/store";
import { Action, Access } from "@/components/careers/Action";
import { Report } from "@/components/careers/Report";
import { DiagnosticForm } from "@/components/careers/DiagnosticForm";
import s from "@/components/careers/talent.module.css";
export const metadata = {
  title: "My application",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer" as const,
};
export const dynamic = "force-dynamic";
export default async function Application() {
  const id = await candidateSession();
  const a = id ? await readApplication(id) : null;
  if (!id || !a)
    return (
      <div className={s.page}>
        <div className={s.access}>
          <div className={s.inline}>
            <div className={s.imprint}>Breakthrough Pulse</div>
            <Link prefetch={false} href="/careers" className={s.text}>
              Careers ↗
            </Link>
          </div>
          <h1>
            My <em>application</em>
          </h1>
          <p>
            Use the email you applied with. Your private link works once and
            expires in 15 minutes.
          </p>
          <Access />
          <p>
            Need help?{" "}
            <a className={s.text} href="mailto:hr@bpulse.dev">
              hr@bpulse.dev
            </a>
          </p>
        </div>
      </div>
    );
  const [d, thread, events] = await Promise.all([
    latestDiagnostic(id),
    getDb().execute<{ body: string; created_at: string }>(
      sql`select body,created_at from career_messages where application_id=${id} and kind<>'access' order by created_at desc limit 100`
    ),
    getDb().execute<{ gate: string; outcome: string; occurred_at: string }>(
      sql`select gate,outcome,occurred_at from gate_events where application_id=${id} order by occurred_at desc limit 100`
    ),
  ]);
  const active = a.state === "active";
  const scenario = d
    ? diagnosticScenarios[d.variant as keyof typeof diagnosticScenarios]
    : null;
  const gate = Number(a.gate);
  const next =
    gate === 0
      ? !d
        ? "We’ll post an update here after reviewing your introduction."
        : d.submitted_at
          ? "Your report is in review."
          : !d.opened_at
            ? "Start when you have time. You’ll have 48 hours from the moment you begin."
            : d.due_at && d.within_window
              ? "Submit your report by " + date(d.due_at)
              : "The 48-hour window has ended. Contact us if you need help."
      : gate === 1
        ? a.interview_at
          ? "Interview scheduled for " + date(a.interview_at)
          : "We’ll share interview arrangements here."
        : gate === 2
          ? a.sample?.work
            ? "Your sample is in review."
            : "Read the paid brief and submit your work below."
          : gate === 3
            ? "Two peers review the sample independently. No action is needed from you."
            : "Follow the arrangements agreed with your supervisor.";
  return (
    <div className={s.page}>
      <div className={s.private}>
        <div className={s.inline}>
          <Link prefetch={false} className={s.text} href="/careers">
            ← Careers
          </Link>
          <Action action="out" endpoint="access" label="Sign out" quiet />
        </div>
        <Access signedIn />
        <div className={s.imprint}>Private application / {a.name}</div>
        <h1>{a.title}</h1>
        <div className={s.reference}>
          <span>Submitted {date(a.submitted_at)}</span>
          <span>Ref. {id}</span>
        </div>
        <Plan app={a} />
        <section className={s.current}>
          <h2>
            {states[a.state] ||
              (gate === 0 && !d
                ? "Application received"
                : "Gate " + gate + " · " + stageNames[gate])}
          </h2>
          {active && <p>{next}</p>}
          {active && gate === 0 && d && !d.opened_at && !d.submitted_at && (
            <Action id={id} action="start" label="Start my 48 hours" />
          )}
          {active &&
            gate === 0 &&
            d?.opened_at &&
            !d.submitted_at &&
            scenario && (
              <>
                <h3>{scenario.company} · Practice repository</h3>
                <p>{scenario.brief}</p>
                <p>
                  Use the files and logs below. Write three to five findings
                  with evidence. Include the limits of your assessment.
                </p>
                <details open>
                  <summary>Repository and logs</summary>
                  <pre>
                    {[
                      ...scenario.tree,
                      ...Object.entries(scenario.keyFiles).map(
                        ([path, text]) => path + "\n" + text
                      ),
                      ...scenario.buildLog,
                      ...scenario.runtimeLog,
                    ].join("\n")}
                  </pre>
                </details>
                {d.due_at &&
                  d.within_window &&
                  (d.draft == null || reportShape(d.draft) ? (
                    <DiagnosticForm id={id} seeded={d.draft} />
                  ) : (
                    <p>
                      We couldn’t open your earlier draft. It’s still on file.
                      Please contact{" "}
                      <a className={s.text} href="mailto:hr@bpulse.dev">
                        hr@bpulse.dev
                      </a>{" "}
                      with your reference.
                    </p>
                  ))}
              </>
            )}
          {active && gate === 2 && a.sample && !a.sample.work && (
            <Action id={id} action="sample" label="Submit work sample">
              <p>{a.sample.brief}</p>
              <p>Agreed fee · {a.sample.fee}</p>
              <label>
                Work and handover notes
                <textarea name="work" required rows={8} maxLength={12000} />
              </label>
              <p>
                Use the approved repository for code. Leave out credentials,
                client information and identifying details.
              </p>
            </Action>
          )}
          {a.offer && ["offered", "accepted"].includes(a.state) && (
            <>
              <p>{a.offer.terms}</p>
              <p>
                Start date · {a.offer.start}
                <br />
                Onboarding owner · {a.offer.owner}
              </p>
              {a.state === "offered" && (
                <Action
                  action="accept"
                  label="Accept this offer"
                  id={id}
                  confirm
                />
              )}
            </>
          )}
        </section>
        <section className={s.messages}>
          <h2>Messages</h2>
          {thread.length === 0 && <p>No messages yet.</p>}
          {thread.map((m, i) => (
            <article key={i}>
              <small>{date(m.created_at)}</small>
              <p>{m.body}</p>
            </article>
          ))}
        </section>
        <details>
          <summary>Application history</summary>
          {events.map((e, i) => (
            <p key={i}>
              {date(e.occurred_at)} ·{" "}
              {e.outcome === "advanced"
                ? "Moved to " + stageNames[Number(e.gate)]
                : e.outcome}
            </p>
          ))}
        </details>
        <details>
          <summary>Submitted work</summary>
          <p>{a.introduction}</p>
          <p>{a.portfolio}</p>
          {d?.payload && <Report report={d.payload} />}
          <p>{a.sample?.work}</p>
        </details>
        <details>
          <summary>Corrections and deletion</summary>
          <p>
            Contact{" "}
            <a className={s.text} href="mailto:hr@bpulse.dev">
              hr@bpulse.dev
            </a>{" "}
            with your reference. Please leave out sensitive documents.
          </p>
          {a.privacy_request ? (
            <p>Your {a.privacy_request} request has been recorded.</p>
          ) : (
            <Action id={id} action="privacy" label="Request review">
              <label>
                Request
                <select name="request">
                  <option value="correction">Correct my data</option>
                  <option value="deletion">Delete my data</option>
                </select>
              </label>
            </Action>
          )}
        </details>
        {(active || a.state === "offered") && gate !== 4 && (
          <details>
            <summary>Withdraw application</summary>
            <p>This ends your application for {a.title}.</p>
            <Action
              action="withdraw"
              label="Withdraw my application"
              id={id}
              confirm
            />
          </details>
        )}
      </div>
    </div>
  );
}
