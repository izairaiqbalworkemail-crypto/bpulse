import type {DiagnosticPayloadInput} from "@/lib/careers/store";
export function Report({report}:{report:DiagnosticPayloadInput}){
 return <><p>{report.read}</p>{report.findings.map((f,i)=><article key={i}><h3>Finding {i+1}</h3><p>{f.observed}</p><p>{f.evidence}</p><p>{f.consequence}</p><p>{f.closing}</p></article>)}<h3>Estimate and limits</h3><p>{report.whatItTakes}</p><p>{report.limits}</p></>
}
