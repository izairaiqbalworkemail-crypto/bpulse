"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { checkReports, type CheckReport } from "@/content/check-reports";

const ease = [0.2, 0.7, 0.1, 1] as const;

function ReportDocument({ report }: Readonly<{ report: CheckReport }>) {
  return (
    <article className="bpe-doc">
      <header className="bpe-doc-head">
        <p>
          <span>Condition report</span>
          {report.prepared ? (
            <span>prepared {report.prepared}</span>
          ) : (
            <span>no date on file</span>
          )}
        </p>
        <h3>Verdict: {report.verdict}</h3>
        <p className="bpe-doc-sub">{report.clientLine}</p>
        {report.preparedNote ? <p className="bpe-doc-note">{report.preparedNote}</p> : null}
      </header>

      <section>
        <h4>The read</h4>
        <p className="bpe-doc-lead">{report.read}</p>
      </section>

      <section>
        <h4>Findings</h4>
        {report.findings.length === 0 ? (
          <p>
            None that require a Close. We do not invent a named keep file to
            prove this.
          </p>
        ) : (
          <ol className="bpe-doc-list">
            {report.findings.map((row) => (
              <li key={row.id}>
                <span>{row.n}</span>
                {row.line}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <h4>What it takes</h4>
        <p>{report.takes}</p>
      </section>

      <section className="bpe-doc-limits">
        <h4>Limits</h4>
        <ul className="bpe-doc-list">
          {report.limits.map((line) => (
            <li key={line}>
              <span aria-hidden="true">—</span>
              {line}
            </li>
          ))}
        </ul>
        <p className="bpe-doc-note">{report.sourceNote}</p>
      </section>
    </article>
  );
}

/** Two real reports, read in full. The tabs behave exactly as before. */
export function CheckReports() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<(typeof checkReports)[number]["id"]>("repair");
  const report = checkReports.find((item) => item.id === active) ?? checkReports[0];

  return (
    <div className="bpe-reports">
      <div role="tablist" aria-label="Sample reports" className="bpe-tabs">
        {checkReports.map((item, index) => {
          const on = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`report-${item.id}`}
              id={`tab-${item.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(item.id)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
                  return;
                }
                event.preventDefault();
                const next =
                  event.key === "ArrowRight"
                    ? (index + 1) % checkReports.length
                    : (index - 1 + checkReports.length) % checkReports.length;
                const id = checkReports[next]?.id;
                if (!id) return;
                setActive(id);
                document.getElementById(`tab-${id}`)?.focus();
              }}
              className={on ? "bpe-tab is-on" : "bpe-tab"}
            >
              {item.tab}
            </button>
          );
        })}
      </div>

      <div className="bp-sr">
        {checkReports
          .filter((item) => item.id !== active)
          .map((item) => (
            <ReportDocument key={item.id} report={item} />
          ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={report.id}
          role="tabpanel"
          id={`report-${report.id}`}
          aria-labelledby={`tab-${report.id}`}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={reduce ? { duration: 0 } : { duration: 0.5, ease }}
        >
          <ReportDocument report={report} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
