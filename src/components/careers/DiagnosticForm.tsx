"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import type { DiagnosticPayloadInput } from "@/lib/careers/store";
import s from "./talent.module.css";
const empty = () => ({
  observed: "",
  consequence: "",
  closing: "",
  evidence: "",
});
export function DiagnosticForm({
  id,
  seeded,
}: {
  id: string;
  seeded: DiagnosticPayloadInput | null;
}) {
  const [report, set] = useState<DiagnosticPayloadInput>(
    seeded ?? {
      read: "",
      findings: [empty(), empty(), empty()],
      whatItTakes: "",
      limits: "",
    }
  );
  const [message, say] = useState("Edits save after a short pause."),
    [busy, wait] = useState(false);
  const saved = useRef(report),
    inFlight = useRef(false);
  const save = useCallback(
    async (submit: boolean) => {
      if (inFlight.current) return;
      inFlight.current = true;
      if (submit) wait(true);
      try {
        const res = await fetch(
          "/api/careers/diagnostic/current/" + (submit ? "submit" : "autosave"),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, report }),
            signal: AbortSignal.timeout(20000),
          }
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          say(data.error || "Please retry.");
          return;
        }
        saved.current = report;
        say(submit ? "Report submitted." : "Draft saved.");
        if (submit) location.reload();
      } catch {
        say("Couldn’t confirm the save. Keep this tab open and retry.");
      } finally {
        inFlight.current = false;
        wait(false);
      }
    },
    [id, report]
  );
  useEffect(() => {
    if (saved.current === report) return;
    const timer = setTimeout(() => void save(false), 4000);
    return () => clearTimeout(timer);
  }, [report, save]);
  function block(
    key: "read" | "whatItTakes" | "limits",
    label: string,
    min: number
  ) {
    return (
      <label>
        {label} <span>At least {min} characters</span>
        <textarea
          rows={4}
          required
          minLength={min}
          maxLength={5000}
          value={report[key]}
          onChange={(e) => set({ ...report, [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <form
      className={s.form}
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        if (inFlight.current) {
          say("Draft saving. Submit again in a moment.");
          return;
        }
        void save(true);
      }}
    >
      <fieldset disabled={busy}>
        {block("read", "Your initial read", 80)}
        {report.findings.map((item, i) => (
          <fieldset key={i}>
            <legend>Finding {i + 1}</legend>
            {(["observed", "consequence", "closing", "evidence"] as const).map(
              (field, j) => (
                <label key={field}>
                  {
                    [
                      "Observation",
                      "Consequence",
                      "Proposed fix",
                      "Evidence or log reference",
                    ][j]
                  }{" "}
                  <span>At least {[30, 30, 20, 10][j]} characters</span>
                  <textarea
                    rows={2}
                    required
                    minLength={[30, 30, 20, 10][j]}
                    maxLength={3500}
                    value={item[field]}
                    onChange={(e) =>
                      set({
                        ...report,
                        findings: report.findings.map((f, k) =>
                          k === i ? { ...f, [field]: e.target.value } : f
                        ),
                      })
                    }
                  />
                </label>
              )
            )}
            {i >= 3 && (
              <button
                className={s.text}
                type="button"
                onClick={() =>
                  set({
                    ...report,
                    findings: report.findings.filter((_, k) => k !== i),
                  })
                }
              >
                Remove finding
              </button>
            )}
          </fieldset>
        ))}
        {report.findings.length < 5 && (
          <button
            type="button"
            className={s.text}
            onClick={() =>
              set({ ...report, findings: [...report.findings, empty()] })
            }
          >
            Add a finding
          </button>
        )}
        {block("whatItTakes", "Work and time required", 40)}
        {block("limits", "What couldn’t you verify?", 20)}
        <p role="status">{message}</p>
        <button
          type="button"
          className={s.text}
          onClick={() => void save(false)}
        >
          Save draft
        </button>
        <button className={s.primary}>Submit diagnostic</button>
      </fieldset>
    </form>
  );
}
