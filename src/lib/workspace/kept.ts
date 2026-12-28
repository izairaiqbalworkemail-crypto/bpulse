import { createHmac } from "node:crypto";
import { findSpecialist } from "@/content/specialists";

const path = "/api/integrations/v1/enquiries";
type Published = {status:string | null; representative:string | null};

// The client and event IDs come exclusively from the authenticated database query.
export async function syncRequests(client:{id:string;email:string},ids:string[]) {
  const result = new Map<string,Published>();
  if (!ids.length) return result;
  try {
    const key = process.env.KEPT_INTEGRATION_KEY;
    const secret = process.env.KEPT_INTEGRATION_SECRET;
    const url = new URL(path,process.env.KEPT_ORIGIN);
    const local = process.env.NODE_ENV !== "production" && ["localhost","127.0.0.1"].includes(url.hostname);
    if (!key || !secret || secret.length < 32 || (!local && url.protocol !== "https:")) throw new Error();
    const body = JSON.stringify({subjectId:client.id,email:client.email,enquiryIds:ids});
    const timestamp = String(Math.floor(Date.now()/1000));
    const signature = createHmac("sha256",secret).update(["POST",path,key,timestamp,body].join("\n")).digest("hex");
    const response = await fetch(url,{
      method:"POST",body,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4000),
      headers:{"content-type":"application/json","x-integration":key,"x-timestamp":timestamp,"x-signature":signature},
    });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (data.subjectId !== client.id || !Array.isArray(data.enquiries)) throw new Error();
    for (const entry of data.enquiries) {
      if (!ids.includes(entry?.id)) continue;
      result.set(entry.id,{
        status:["active","paused","completed","archived"].includes(entry.status) ? entry.status : null,
        representative: typeof entry.representative === "string" ? findSpecialist(entry.representative)?.name ?? null : null,
      });
    }
  } catch {
    // Submissions are the durable source for retries. A Kept outage cannot hide a filing.
    console.warn("[workspace] Kept sync pending");
  }
  return result;
}
