import { reportShape } from "@/lib/careers/candidate";
import type { DiagnosticPayloadInput } from "@/lib/careers/store";
export function Report({ report }: { report: DiagnosticPayloadInput }) {
  if (!reportShape(report))
    return (
      <p>
        We couldn’t display this report. Contact hr@bpulse.dev with the
        application reference.
      </p>
    );
  return (
    <>
      <p>{report.read}</p>
      {report.findings.map((f, i) => (
        <article key={i}>
          <h3>Finding {i + 1}</h3>
          <p>{f.observed}</p>
          <p>{f.evidence}</p>
          <p>{f.consequence}</p>
          <p>{f.closing}</p>
        </article>
      ))}
      <h3>Estimate and limits</h3>
      <p>{report.whatItTakes}</p>
      <p>{report.limits}</p>
    </>
  );
}
