"use client";

import { useState } from "react";
import { Icon } from "@/components/pulse/cleanup/Icon";
import s from "./campaign.module.css";

const areas = [
  {
    title: "Security",
    icon: "shield",
    file: "export.ts",
    question: "Who can download an invoice?",
    before: ["const rows = await invoices.all()", "return csv(rows)"],
    after: [
      "const owner = session.accountId",
      "const rows = await invoices.for(owner)",
      "return csv(rows)",
    ],
    risk: "The screen filters by account. Downloading a CSV skips that filter and mixes invoices from different accounts.",
    proof: "Two test accounts export the same day. Each download contains only that account’s invoices.",
  },
  {
    title: "Architecture",
    icon: "layers",
    file: "checkout.ts",
    question: "Where does the total come from?",
    before: ["const due = subtotal * 1.2", "await saveInvoice(due)"],
    after: ["const due = pricing.total(order)", "await saveInvoice(due)"],
    risk: "Checkout calculates tax separately from the invoice. Changing one formula could leave the two totals out of sync.",
    proof:
      "Checkout and invoicing now use one pricing rule. The test compares their totals for a discounted order.",
  },
  {
    title: "Performance",
    icon: "speed",
    file: "export.ts",
    question: "What happens as the file grows?",
    before: ["const rows = await invoices.for(owner)", "return csv(rows)"],
    after: ["const batches = invoices.pages(owner)", "return streamCsv(batches)"],
    risk: "The whole export sits in memory before the first row reaches the browser. A large file can stop the worker.",
    proof:
      "The same large fixture completes in batches within the worker limit. Every expected invoice appears once.",
  },
  {
    title: "Testing",
    icon: "tests",
    file: "invoice.test.ts",
    question: "What if someone clicks twice?",
    before: ["await submit(order)", "expect(screen.success).toBeVisible()"],
    after: [
      "await doubleClick(save)",
      "const rows = await saved(order.id)",
      "expect(rows).toHaveLength(1)",
    ],
    risk: "A success message proves that the page responded. It says nothing about how many invoices were saved.",
    proof:
      "A regression test repeats the click and checks storage. After adding a unique order reference, only one invoice is saved.",
  },
  {
    title: <>Deployment</>,
    icon: "deploy",
    file: "release.sh",
    question: "Can we undo a bad release?",
    before: ['publish "$build"'],
    after: ["previous=$(current_build)", 'publish "$build"', 'health_check || restore "$previous"'],
    risk: "Publishing ends the job. If the new version fails to start, the team has to find the last working build by hand.",
    proof:
      "We rehearse a failed health check in staging. The previous build returns and serves a test request.",
  },
  {
    title: "Maintainability",
    icon: "maintain",
    file: "invoice.ts",
    question: "Can you change a rule in one place?",
    before: ["if (age > 30 && balance > 0) {", "  await remind(invoice)", "}"],
    after: ["if (isOverdue(invoice, terms)) {", "  await remind(invoice)", "}"],
    risk: "A payment deadline is buried in the reminder job. Changing an account’s terms could trigger an early reminder.",
    proof:
      "A named rule uses each account’s terms. Tests check the day before and after its payment deadline.",
  },
] as const;

export function Audit() {
  const [selected, select] = useState(0);
  const [after, change] = useState(false);
  const area = areas[selected];
  return (
    <section className={s.band} aria-labelledby="audit-heading" id="audit">
      <div className="bp-shell">
        <p className={s.label}>Interactive audit</p>
        <div className={s.heading}>
          <h2 id="audit-heading">What changes under the hood?</h2>
          <p>
            Explore six engineering disciplines through a sample invoicing app. Switch between the issue
            and the fix.
          </p>
        </div>
        <noscript>
          <ul>
            {areas.map((area) => (
              <li key={area.icon}>
                <strong>{area.title}</strong> {area.risk} {area.proof}
              </li>
            ))}
          </ul>
        </noscript>
        <div className={s.audit} data-cleanup-js="">
          <div className={s.disciplines} role="group" aria-label="Engineering disciplines">
            {areas.map(({ icon, title }, i) => (
              <button key={icon} type="button" aria-pressed={i === selected} onClick={() => select(i)}>
                <Icon name={icon} />
                {title}
                <Icon name="arrow" size={18} />
              </button>
            ))}
          </div>
          <div className={s.editor}>
            <header>
              <span>
                <Icon name="maintain" size={16} />
                {area.file}
              </span>
              <div className={s.switcher} role="group" aria-label="Audit comparison">
                <button type="button" aria-pressed={!after} onClick={() => change(false)}>
                  Before
                </button>
                <button type="button" aria-pressed={after} onClick={() => change(true)}>
                  After
                </button>
              </div>
            </header>
            <div aria-live="polite" aria-atomic="true">
              <div className={s.diff} key={area.icon + after} data-after={after}>
                <h3>{area.question}</h3>
                <pre>
                  <code>
                    {(after ? area.after : area.before).map((line, i) => (
                      <span key={line}>
                        <i aria-hidden="true">{i + 1}</i>
                        <b aria-hidden="true">{after ? "+" : "−"}</b>
                        {line}
                        {"\n"}
                      </span>
                    ))}
                  </code>
                </pre>
                <strong>
                  <Icon name={after ? "check" : "warning"} size={17} />
                  {after ? "Verified in the example" : "Issue found"}
                </strong>
                <p>{after ? area.proof : area.risk}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const work = [
  [
    "Account isolation",
    "Verified",
    "The two-account test passes. We’ve attached the CSV comparison to SEC-01.",
  ],
  [
    "Large exports",
    "In progress",
    "The worker now streams one batch at a time. We’re comparing every exported ID against the staging fixture.",
  ],
  [
    "Failure alerts",
    "Next",
    "Choose who should receive an alert when an export fails. We’ll test delivery together before release.",
  ],
];
export function Workspace() {
  const [item, setItem] = useState(1);
  return (
    <section className={s.band} aria-labelledby="workspace">
      <div className={"bp-shell " + s.split}>
        <div>
          <p className={s.label}>Client workspace</p>
          <h2 id="workspace">Follow each fix.</h2>
          <p className={s.lede}>
            See what passed, what’s underway and where we need your input. Select a milestone in this
            preview to read the engineer’s update.
          </p>
          <a href="#enquiry" className={s.link}>
            Talk through your launch <Icon name="arrow" />
          </a>
        </div>
        <noscript>
          <ul>
            {work.map(([name, status, note]) => (
              <li key={name}>
                <strong>
                  {name} · {status}
                </strong>{" "}
                {note}
              </li>
            ))}
          </ul>
        </noscript>
        <div className={s.workspace} data-cleanup-js="">
          <header>
            <strong>Invoice exports</strong>
            <span>Workspace preview</span>
          </header>
          <div role="group" aria-label="Example milestones">
            {work.map(([name, status], i) => (
              <button type="button" key={name} aria-pressed={item === i} onClick={() => setItem(i)}>
                <i>{i === 0 ? <Icon name="check" size={14} /> : i + 1}</i>
                {name}
                <span>{status}</span>
              </button>
            ))}
          </div>
          <div className={s.update} aria-live="polite">
            <strong>Engineer update · {work[item][0]}</strong>
            <p key={item}>{work[item][2]}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
