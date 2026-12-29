#!/usr/bin/env node
/**
 * Mission 014 storage and malware certification against the isolated API.
 * Reads session cookies from the seed file and prints no tokens or file bodies.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const API = process.env.CERT_API ?? "http://127.0.0.1:18081";
if (!["localhost","127.0.0.1"].includes(new URL(API).hostname)) {
  console.error("refusing a non-local CERT_API");
  process.exit(1);
}

const seed = JSON.parse(readFileSync(process.env.CERT_SEED ?? "/tmp/bpulse-m014-seed.json", "utf8"));
const org = process.env.CERT_ORG;
const project = process.env.CERT_PROJECT;
const otherOrg = process.env.CERT_OTHER_ORG;
if (!org || !project || !otherOrg) {
  console.error("CERT_ORG, CERT_PROJECT and CERT_OTHER_ORG are required");
  process.exit(1);
}

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}

async function call(token, method, path, body, headers = {}) {
  const response = await fetch(API + path, {
    method,
    headers: {
      Cookie: `bpulse_session=${token}`,
      ...headers,
    },
    body,
  });
  const buf = Buffer.from(await response.arrayBuffer());
  return { status: response.status, buf, type: response.headers.get("content-type") ?? "" };
}

function multipart(fields, filename, bytes, contentType) {
  const boundary = "bpulse014boundary";
  const chunks = [];
  for (const [name, value] of Object.entries(fields)) {
    chunks.push(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`);
  }
  chunks.push(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`,
  );
  return {
    body: Buffer.concat([Buffer.from(chunks.join("")), bytes, Buffer.from(`\r\n--${boundary}--\r\n`)]),
    type: `multipart/form-data; boundary=${boundary}`,
  };
}

async function waitScan(token, documentId, versionId, orgId) {
  for (let i = 0; i < 30; i++) {
    const listed = await call(token, "GET", `/api/v1/projects/${project}/documents?org=${orgId}`);
    const page = JSON.parse(listed.buf.toString("utf8"));
    const doc = (page.documents ?? []).find((item) => item.id === documentId);
    const version = doc?.versions?.find((item) => item.id === versionId);
    if (version && version.scan_status && version.scan_status !== "pending") return version;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return null;
}

const staff = seed.staff_token;
const client = seed.token;
const other = seed.second_token;
const cleanBytes = Buffer.from("mission 014 clean storage notes\n");
const cleanDigest = createHash("sha256").update(cleanBytes).digest("hex");

const health = await fetch(API + "/healthz");
record("isolated api health", health.ok, String(health.status));

const upload = multipart({ title: "Cert clean notes", category: "report" }, "notes.txt", cleanBytes, "text/plain");
const created = await call(
  staff,
  "POST",
  `/api/v1/admin/projects/${project}/documents?org=${org}`,
  upload.body,
  { "Content-Type": upload.type },
);
let documentId = "";
let versionId = "";
if (created.status === 201) {
  const doc = JSON.parse(created.buf.toString("utf8")).document;
  documentId = doc.id;
  versionId = doc.versions?.[0]?.id ?? "";
}
record("upload accepted", created.status === 201 && Boolean(documentId && versionId), `status ${created.status}`);

const pendingDownload = versionId
  ? await call(staff, "GET", `/api/v1/documents/${documentId}/versions/${versionId}/download?org=${org}`)
  : { status: 0 };
record("download refused before scan", pendingDownload.status === 409 || pendingDownload.status === 404, `status ${pendingDownload.status}`);

let scanned = versionId ? await waitScan(staff, documentId, versionId, org) : null;
if (process.env.CERT_EXPECT_OUTAGE === "1") {
  record("worker recorded failed scan", scanned?.scan_status === "failed", scanned?.scan_status ?? "timeout");
  const refused = await call(staff, "GET", `/api/v1/documents/${documentId}/versions/${versionId}/download?org=${org}`);
  record("download blocked during outage", refused.status === 409, `status ${refused.status}`);
  const publish = await call(staff, "POST", `/api/v1/admin/documents/${documentId}/publication?org=${org}`,
    JSON.stringify({ publish: true }), { "Content-Type": "application/json" });
  record("publication blocked during outage", publish.status === 409, `status ${publish.status}`);
  console.log("Waiting for healthy worker");
  for (let i = 0; i < 100 && scanned?.scan_status === "failed"; i++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    scanned = await waitScan(staff, documentId, versionId, org);
  }
  record("same version recovered without resubmission", scanned?.id === versionId && scanned.scan_status === "clean",
    scanned?.scan_status ?? "timeout");
}
record("clean file passes ClamAV", scanned?.scan_status === "clean", scanned?.scan_status ?? "timeout");

const published = documentId
  ? await call(
      staff,
      "POST",
      `/api/v1/admin/documents/${documentId}/publication?org=${org}`,
      JSON.stringify({ publish: true }),
      { "Content-Type": "application/json" },
    )
  : { status: 0 };
record("publication", published.status === 200, `status ${published.status}`);

const downloaded = versionId
  ? await call(client, "GET", `/api/v1/documents/${documentId}/versions/${versionId}/download`)
  : { status: 0, buf: Buffer.alloc(0) };
const downloadedDigest = createHash("sha256").update(downloaded.buf).digest("hex");
record(
  "authorized download matches digest",
  downloaded.status === 200 && downloadedDigest === cleanDigest,
  `status ${downloaded.status}`,
);

const stranger = versionId
  ? await call(other, "GET", `/api/v1/documents/${documentId}/versions/${versionId}/download?org=${otherOrg}`)
  : { status: 0 };
record("cross-organization download denied", stranger.status === 404 || stranger.status === 403, `status ${stranger.status}`);

const again = versionId
  ? await call(client, "GET", `/api/v1/documents/${documentId}/versions/${versionId}/download`)
  : { status: 0 };
record("repeat download stays authorized", again.status === 200, `status ${again.status}`);

const withdrawn=await call(staff,"POST",`/api/v1/admin/documents/${documentId}/publication?org=${org}`,JSON.stringify({publish:false}),{"Content-Type":"application/json"})
const revoked=await call(client,"GET",`/api/v1/documents/${documentId}/versions/${versionId}/download`)
record("withdrawal revokes existing file link",withdrawn.status===200 && [403,404,409].includes(revoked.status),`status ${revoked.status}`)
const versionUpload = multipart({ title: "Cert second version", category: "report" }, "notes-v2.txt", Buffer.from("version two\n"), "text/plain");
const second = documentId
  ? await call(
      staff,
      "POST",
      `/api/v1/admin/documents/${documentId}/versions?org=${org}`,
      versionUpload.body,
      { "Content-Type": versionUpload.type },
    )
  : { status: 0, buf: Buffer.alloc(0) };
record("immutable new version accepted", second.status === 201, `status ${second.status}`);

const eicar = Buffer.from("X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*");
const bad = multipart({ title: "Cert eicar", category: "evidence" }, "eicar.txt", eicar, "text/plain");
const infected = await call(
  staff,
  "POST",
  `/api/v1/admin/projects/${project}/documents?org=${org}`,
  bad.body,
  { "Content-Type": bad.type },
);
let infectedDoc = "";
let infectedVer = "";
if (infected.status === 201) {
  const doc = JSON.parse(infected.buf.toString("utf8")).document;
  infectedDoc = doc.id;
  infectedVer = doc.versions?.[0]?.id ?? "";
}
const infectedScan = infectedVer ? await waitScan(staff, infectedDoc, infectedVer, org) : null;
record("EICAR stays unclean", infectedScan?.scan_status === "infected", infectedScan?.scan_status ?? "timeout");
if (infectedDoc) {
  await call(
    staff,
    "POST",
    `/api/v1/admin/documents/${infectedDoc}/publication?org=${org}`,
    JSON.stringify({ publish: true }),
    { "Content-Type": "application/json" },
  );
}
const infectedDownload = infectedVer
  ? await call(staff, "GET", `/api/v1/documents/${infectedDoc}/versions/${infectedVer}/download?org=${org}`)
  : { status: 0 };
record("EICAR download refused", infectedDownload.status === 409, `status ${infectedDownload.status}`);

const huge = Buffer.alloc(1024, 97);
// Oversized relative to a later check uses the configured 50 MiB ceiling only if needed.
// A truncated multipart body exercises interrupted upload handling.
const interrupted = await fetch(API + `/api/v1/admin/projects/${project}/documents?org=${org}`, {
  method: "POST",
  headers: {
    Cookie: `bpulse_session=${staff}`,
    "Content-Type": upload.type,
  },
  body: upload.body.subarray(0, Math.max(20, upload.body.length - 12)),
}).catch((err) => ({ status: 0, err }));
record("interrupted upload does not succeed", !interrupted.status || interrupted.status >= 400, `status ${interrupted.status ?? 0}`);

const anon = await fetch(`${process.env.S3_PUBLIC ?? "http://127.0.0.1:9000"}/${process.env.S3_BUCKET ?? "bpulse-docs"}/`);
record("bucket listing is not public", anon.status === 403, `status ${anon.status}`);

const out = process.env.CERT_OUT ?? "/tmp/bpulse-storage-cert-014.json";
writeFileSync(out, JSON.stringify({ api: API, results }, null, 2));
const failed = results.filter((item) => !item.ok);
console.log(failed.length ? `STORAGE CERT FAIL ${failed.length}` : "STORAGE CERT OK");
process.exit(failed.length ? 1 : 0);
