"use client";

import Link from "next/link";
import lab from "./lab.module.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import invoice from "./invoice-review.json";
import { useExhibit } from "@/components/pulse/cleanup/useExhibit";
import { Icon } from "@/components/pulse/cleanup/Icon";
import s from "./campaign.module.css";

const examples = [
  {
    title: "Duplicate code",
    icon: "layers",
    file: "invoice.mjs",
    before: invoice.before.lines,
    after: invoice.after.lines,
    risk: "Look at the tax line. It says $12, but 10% of the discounted price is $10. That’s where the extra $2 came from.",
    value:
      "We deleted the second tax calculation. The invoice now uses the checkout total of $110. Balance due is zero, and all four pricing tests pass.",
    proof: "Run the four pricing tests in the downloadable sample app.",
  },
  {
    title: "Security",
    icon: "shield",
    file: "export.ts",
    before: ["const owner = input.ownerId", "return invoices.export(owner)"],
    after: [
      "const user = await session.require()",
      'await requireRole(user, "export")',
      "return invoices.export(user.id)",
    ],
    risk: "Change the account number in the download request and you could get somebody else’s invoices.",
    value:
      "The server reads the account from your session and checks whether you’re allowed to download the file.",
    proof: "Reject signed-out and read-only requests. Export as two owners and compare the files.",
  },
  {
    title: "Performance",
    icon: "speed",
    file: "inbox.ts",
    before: [
      "const rows = await allInvoices(owner)",
      "for (const row of rows)",
      "  row.lines = await getLines(row.id)",
    ],
    after: [
      "// Index invoices by owner and id",
      "return invoices.page({",
      "  owner, after: cursor, limit: 25,",
      '  include: "lineCount"',
      "})",
    ],
    risk: "The list fetches every invoice and requests each set of line items just to show a count.",
    value:
      "We ask for 25 invoices and their line counts in one request. The rest can wait until you turn the page.",
    proof: "Inspect the query plan, count requests and check that pages have no gaps or repeats.",
  },
  {
    title: "AI integration",
    icon: "branch",
    file: "summary.ts",
    before: ["const reply = await summarize(order)", "showSummary(reply)"],
    after: [
      "const result = await retry(() =>",
      "  summarize(order).then(validate),",
      "  { attempts: 2 }",
      ").catch(() => null)",
      "if (!result) return manual()",
      "showSummary(result)",
    ],
    risk: "Unexpected model output can break the review screen and leave the invoice stuck.",
    value:
      "We check the summary and try once more if it’s missing a field. If that fails, the customer can finish the invoice by hand.",
    proof: "Try missing fields and timeouts. Check that the manual editor retains the draft.",
  },
  {
    title: "SaaS billing",
    icon: "lock",
    file: "plans.ts",
    before: ['if (input.plan === "pro")', "  return exportPdf(order)"],
    after: [
      "// Provider webhook",
      "const event = verifySignature(request)",
      "await applyEventOnce(event)",
      "// Server export handler",
      "const user = await session.require()",
      'await requirePlan(user.id, "pro")',
      "return exportOwnedPdf(user.id, order)",
    ],
    risk: "A cancelled customer can still download Pro PDFs by telling the browser they’re on the Pro plan.",
    value:
      "The server checks the latest subscription record from the payment provider before it sends a PDF.",
    proof: "Replay a sandbox event, then cancel the plan and confirm the export is blocked.",
  },
  {
    title: "Frontend",
    icon: "maintain",
    file: "actions.tsx",
    before: ["<div onClick={save}>Save</div>", "<span onClick={save}>Save</span>"],
    after: [
      "function SaveButton({ save }) {",
      '  return <button type="button"',
      "    className={styles.action}",
      "    onClick={save}>Save</button>",
      "}",
      "/* .action uses var(--space-3) */",
    ],
    risk: "Try saving with the keyboard. Tab skips right past Save on both screens. One uses a div and the other uses a span.",
    value:
      "We replaced both copies with the same HTML button. Tab now lands on Save. Enter and Space both work.",
    proof: "Use Tab, Enter and Space on both screens. Each activation should save exactly once.",
  },
] as const;

const modes = ["Diff", "Before", "After"] as const;
type Mode = (typeof modes)[number];
const sides = ["before", "after"] as const;

const headlines = [
  "The $2 invoice.",
  "Someone else’s file.",
  "The inbox takes 101 requests.",
  "The summary never arrives.",
  "A cancelled plan still downloads.",
  "Save skips the keyboard.",
] as const;

// These are local illustrations. Only the first example is a browser capture.
function SampleDevice({ index, repaired }: { index: number; repaired: boolean }) {
  const demo = [
    {title:"Invoice export", action:"Preview file", rows:[
      ["Signed in as", "Studio Day"], ["Invoice", repaired?"INV-1042":"INV-2084"], ["File owner",repaired?"Studio Day":"Studio Night"]
    ], result:repaired?"Only your invoices":"Another account’s invoice", detail:repaired?"The account check keeps the export private.":"This sample includes a row belonging to Studio Night."},
    {title:"Invoice list",action:"View requests",rows:[
      ["Invoices in sample","100"],["Rows fetched",repaired?"25":"100"],["Extra requests",repaired?"0":"100"]
    ],result:repaired?"One request":"101 requests",detail:repaired?"The first page includes line counts for 25 invoices.":"One request for the list, then one more for each invoice."},
    {title:"Order summary",action:"View draft",rows:[
      ["Invoice","INV-1042"],["Customer","Studio Day"],["Summary",repaired?"Edit by hand":"Missing"]
    ],result:repaired?"Draft ready to edit":"Summary unavailable",detail:repaired?"Recording session · Studio A · 2 hours. The original order is intact.":"The sample response has no summary. The review screen won’t open."},
    {title:"PDF export",action:"View plan",rows:[
      ["Plan on file","Cancelled"],["Browser setting","Pro"],["Download",repaired?"Unavailable":"Enabled"]
    ],result:repaired?"Subscription required":"Expired plan accepted",detail:repaired?"The export checks the current subscription before creating a file.":"This example trusts an outdated plan saved in the browser."},
    {title:"Keyboard check",action:"Check keys",rows:[
      ["Tab",repaired?"Focuses Save":"Skips Save"],["Enter",repaired?"Saves":"No action"],["Space",repaired?"Saves":"No action"]
    ],result:repaired?"All three keys work":"Mouse required",detail:repaired?"The standard Save button works with both the keyboard and a mouse.":"Without a native button, keyboard users can’t reach Save."}
  ][index-1];
  return (
    <div className={lab.device}>
      <div className={lab.glass}>
        <header><Icon name={examples[index].icon} size={20}/>{demo.title}</header>
        <div key={String(repaired)} className={lab.readout}>
          <dl>{demo.rows.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
          <strong><Icon name={repaired?"check":"warning"} size={18}/>{demo.result}</strong>
        </div>
      </div>
    </div>
  );
}

function InvoiceLedger({ repaired }: { repaired: boolean }) {
  const original = invoice.before;
  const fixed = invoice.after;
  const rows = [
    ["Recording session", "$120.00", "$120.00"],
    ["Discount", "−$20.00", "−$20.00"],
    ["Tax (10%)", original.tax, fixed.tax],
    ["Invoice total", original.invoice, fixed.invoice],
    ["Paid at checkout", original.checkout, fixed.checkout],
    ["Balance due", original.balance, fixed.balance],
  ] as const;
  return (
    <div className={lab.ledger} data-fixed={repaired}>
      <header>
        <strong>Studio Day</strong>
        <span>INV-1042</span>
      </header>
      <table>
        <thead>
          <tr>
            <th scope="col">Line</th>
            <th scope="col">Original</th>
            <th scope="col">After repair</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([line, before, after]) => (
            <tr key={line} data-mark={line.startsWith("Tax") || line.startsWith("Balance") || undefined}>
              <th scope="row">{line}</th>
              <td>{before}</td>
              <td>{after}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {repaired
          ? "Tax now uses the discounted $100. The invoice total matches checkout."
          : "Tax used the full $120. Checkout had already taken the discount."}
      </p>
    </div>
  );
}

function Exhibit({ index, repaired }: { index: number; repaired: boolean }) {
  return (
    <figure className={lab.exhibit} data-fixed={repaired}>
      {index === 0 ? <InvoiceLedger repaired={repaired} /> : <SampleDevice index={index} repaired={repaired} />}
      <figcaption>
        {index === 0 ? "Sample shop · Original and repaired totals" : "Illustrative workflow"} /{" "}
        {repaired ? "After" : "Before"}
      </figcaption>
    </figure>
  );
}

function Checks() {
  return (
    <div className={lab.checks}>
      <h4>Four pricing tests</h4>
      <table>
        <thead>
          <tr>
            <th>Order</th>
            <th>Before</th>
            <th>After</th>
          </tr>
        </thead>
        <tbody>
          {invoice.after.tests.map(({ name }, index) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {sides.map((side) => (
                <td key={side} data-pass={invoice[side].tests[index].pass}>
                  {invoice[side].tests[index].pass ? "Pass" : "Fail"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={lab.files}>
        <a href="/cleanup-lab/invoice-demo.zip" download>
          <Icon name="download" size={17} />
          Download sample repo
        </a>
        <a href="/cleanup-lab/invoice.patch" download>
          <Icon name="download" size={17} />
          Patch
        </a>
      </div>
    </div>
  );
}

function CodeLine({ line }: { line: string }) {
  if (line.trim().startsWith("/")) return <span className={lab.comment}>{line}</span>;
  // Only highlight the fixed excerpts. Render text through React.
  const parts = line.split(
    /("[^"]*"|\b(?:const|let|if|for|of|function|export|return|await|null|\d+)\b|\b\w+(?=\())/g,
  );
  return (
    <span>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const token = /^["\d]/.test(part) ? "literal" : parts[i + 1].startsWith("(") ? "call" : "keyword";
        return (
          <span key={i} data-token={token}>
            {part}
          </span>
        );
      })}
    </span>
  );
}

function Notes({ index }: { index: number }) {
  const [mode, change] = useState<Mode>("Diff");
  const area = examples[index];
  return (
    <details className={lab.notes}>
      <summary>
        <Icon name="maintain" />
        {index === 0 ? "See the code and tests" : "See the code and verification steps"}
        <Icon name="plus" />
      </summary>
      <div className={lab.inside}>
        <div>
          <div className={lab.file}>
            <strong>{area.file}</strong>
            <div role="group" aria-label="Code comparison">
              {modes.map((label) => (
                <button key={label} type="button" aria-pressed={mode === label} onClick={() => change(label)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <pre>
            {sides.map((side) =>
              mode === "Diff" || mode.toLowerCase() === side ? (
                <code key={side} data-side={side}>
                  <span className={lab.revision}>
                    {side} {index === 0 && " · " + invoice[side].commit.slice(0, 7)}
                  </span>
                  {area[side].map((line, i) => (
                    <CodeLine key={i} line={line + "\n"} />
                  ))}
                </code>
              ) : null,
            )}
          </pre>
        </div>
        {index === 0 ? (
          <Checks />
        ) : (
          <div>
            <h4>How to verify</h4>
            <p>{area.proof}</p>
            <a className={lab.cta} href="#launch-check">
              Build a launch checklist <Icon name="arrow" size={18} />
            </a>
          </div>
        )}
      </div>
    </details>
  );
}

function Case({ index }: { index: number }) {
  const [repaired, repair] = useState(false);
  const { ref, visible, motion } = useExhibit<HTMLDivElement>();
  const area = examples[index];
  useEffect(() => {
    if (!visible || !motion) return;
    const timer = window.setInterval(() => repair((value) => !value), 4200);
    return () => window.clearInterval(timer);
  }, [visible, motion]);
  return (
    <>
      <div ref={ref} className={lab.spread}>
        <div className={lab.story}>
          <p>
            0{index + 1} / 06 &nbsp; · &nbsp; {index === 0 ? "Sample app" : "Code walkthrough"}
          </p>
          <h3>{headlines[index]}</h3>

          <p className={lab.explain}>
            <span aria-hidden={repaired}>{area.risk}</span>
            <span aria-hidden={!repaired}>{area.value}</span>
          </p>
        </div>
        <div className={lab.display}>
          <Exhibit index={index} repaired={repaired} />
        </div>
      </div>
      <Notes index={index} />
    </>
  );
}

export function CleanupLab() {
  const [selected, select] = useState(0);
  return (
    <section className={lab.lab} aria-labelledby="audit-heading" id="audit">
      <div className="bp-shell">
        <div className={lab.index}>
          <h2 id="audit-heading">Six bugs we keep seeing</h2>
          <div role="group" aria-label="Cleanup examples" data-cleanup-js="">
            {examples.map(({ title }, i) => (
              <button key={title} type="button" aria-pressed={selected === i} onClick={() => select(i)}>
                {title}
              </button>
            ))}
          </div>
        </div>
        <noscript>
          {examples.map((example) => (
            <p key={example.title}>
              <strong>{example.title}</strong> {example.risk} {example.value} {example.proof}
            </p>
          ))}
          <a className={lab.cta} href="/cleanup-lab/invoice-demo.zip" download>
            Download sample repo
          </a>
        </noscript>
        <div data-cleanup-js="">
          <Case key={selected} index={selected} />
        </div>
        <nav className={lab.links} aria-label="Plan a repair">
          <a href="#enquiry">
            Request a review <Icon name="arrow" size={16} />
          </a>
          <a href="#launch-check">Launch checklist</a>
          <a href="#people-heading">Engineers</a>
          <a href="#report">Sample report</a>
          <a href="#packages">Cleanup pricing</a>
          <Link href="/match">Match my project</Link>
        </nav>
      </div>
    </section>
  );
}

export function ReportDetails({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  // A report can be opened from this page or linked directly from another route.
  useEffect(() => {
    function revealReport() {
      if (!["#report", "#workspace"].includes(location.hash)) return;
      const report = ref.current;
      if (report && !report.open) {
        report.open = true;
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
      }
    }
    revealReport();
    window.addEventListener("hashchange", revealReport);
    return () => window.removeEventListener("hashchange", revealReport);
  }, []);
  return <details ref={ref}>{children}</details>;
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
    <section aria-labelledby="workspace">
      <h3 id="workspace">Repair log</h3>
      <p className={s.note}>
        The report lists three problems. Select one to read the engineer’s update in this sample workspace.
      </p>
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
      <a href="#enquiry" className={s.link}>
        Ask about a similar bug <Icon name="arrow" />
      </a>
    </section>
  );
}
