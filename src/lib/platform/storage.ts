import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** Private keys are generated here and never include a client-supplied path. */
export function documentKey(
  engagementId: string,
  originalName: string
): string {
  if (!UUID.test(engagementId)) throw new Error("Invalid engagement id.");
  const extension = extensionOf(originalName);
  return `engagements/${engagementId}/${randomUUID()}${extension ? "." + extension : ""}`;
}

export function extensionOf(name: string): string {
  return /\.([a-z0-9]{1,10})$/i.exec(name.trim())?.[1]?.toLowerCase() ?? "";
}

function validKey(key: string) {
  const [prefix, project, file, ...rest] = key.split("/");
  return (
    prefix === "engagements" &&
    UUID.test(project) &&
    !rest.length &&
    UUID.test(file?.replace(/\.[a-z0-9]{1,10}$/i, ""))
  );
}

export function localDocumentStorage() {
  const adapter = process.env.DOCUMENT_STORAGE_ADAPTER;
  if (!adapter)
    return process.env.NODE_ENV !== "production" && !process.env.VERCEL;
  // Exercise a production build only against an explicitly isolated local database.
  return (
    adapter === "local-test" &&
    !process.env.VERCEL &&
    !!process.env.DOCUMENT_STORAGE_DIR &&
    !!process.env.DATABASE_URL &&
    ["localhost", "127.0.0.1", "[::1]"].includes(
      new URL(process.env.DATABASE_URL).hostname
    )
  );
}

function resolveKey(key: string): string {
  const base = path.resolve(process.env.DOCUMENT_STORAGE_DIR || ".storage");
  const publicRoot = path.resolve("public");
  if (
    base === publicRoot ||
    base.startsWith(publicRoot + path.sep) ||
    !validKey(key)
  ) {
    throw new Error("Invalid private storage location.");
  }
  return path.resolve(base, key);
}

/** Check the bucket before each operation. No signed or public URL reaches a browser. */
async function remote(
  key: string,
  method: "GET" | "POST" | "DELETE",
  bytes?: Buffer
) {
  const dedicated = process.env.DOCUMENT_STORAGE_URL || process.env.DOCUMENT_STORAGE_SERVICE_KEY;
  const origin = (dedicated ? process.env.DOCUMENT_STORAGE_URL : process.env.NEXT_PUBLIC_SUPABASE_URL)?.replace(/\/$/, "");
  const token = dedicated ? process.env.DOCUMENT_STORAGE_SERVICE_KEY : process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.DOCUMENT_STORAGE_BUCKET;
  if (
    process.env.DOCUMENT_STORAGE_ADAPTER !== "supabase" ||
    !origin ||
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin) ||
    !token ||
    !bucket ||
    !/^[a-z0-9_-]+$/i.test(bucket) ||
    !validKey(key)
  ) {
    throw new Error("Private document storage is not configured.");
  }
  const base = origin + "/storage/v1";
  const headers = { apikey: token, Authorization: "Bearer " + token };
  const options = {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  } as const;
  const check = await fetch(base + "/bucket/" + bucket, {
    ...options,
    headers,
  });
  if (!check.ok || (await check.json()).public !== false)
    throw new Error("Private bucket required.");
  const object = base + "/object/" + bucket;
  const response = await fetch(
    method === "DELETE" ? object : object + "/" + key,
    {
      ...options,
      method,
      headers: {
        ...headers,
        "Content-Type":
          method === "DELETE" ? "application/json" : "application/octet-stream",
      },
      body:
        method === "DELETE"
          ? JSON.stringify({ prefixes: [key] })
          : bytes && new Uint8Array(bytes),
    }
  );
  if (!response.ok) throw new Error("Private storage request failed.");
  return response;
}

export type StoredObject = { bytes: Buffer; checksum: string };

const checksum = (bytes: Buffer) =>
  createHash("sha256").update(bytes).digest("hex");

export async function putObject(
  key: string,
  bytes: Buffer
): Promise<{ checksum: string }> {
  if (!bytes.length || bytes.length > DOCUMENT_LIMITS.maxBytes)
    throw new Error("Invalid file size.");
  if (localDocumentStorage()) {
    const target = resolveKey(key);
    await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    await writeFile(target, bytes, { flag: "wx", mode: 0o600 });
  } else {
    await remote(key, "POST", bytes);
  }
  return { checksum: checksum(bytes) };
}

export async function getObject(key: string): Promise<StoredObject | null> {
  try {
    const bytes = localDocumentStorage()
      ? await readFile(resolveKey(key))
      : Buffer.from(await (await remote(key, "GET")).arrayBuffer());
    if (!bytes.length || bytes.length > DOCUMENT_LIMITS.maxBytes) return null;
    return { bytes, checksum: checksum(bytes) };
  } catch {
    return null;
  }
}

export async function removeObject(key: string): Promise<void> {
  if (!localDocumentStorage()) {
    await remote(key, "DELETE");
    return;
  }
  try {
    await unlink(resolveKey(key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

/** Reserve room for the multipart envelope under the default Vercel body limit. */
export function documentUploadMiB() {
  return process.env.VERCEL ? 4 : 25;
}

export const DOCUMENT_LIMITS = {
  maxBytes: 25 * 1024 * 1024,
  allowedExtensions: new Set([
    "pdf",
    "png",
    "jpg",
    "jpeg",
    "webp",
    "gif",
    "svg",
    "txt",
    "md",
    "csv",
    "json",
    "zip",
    "doc",
    "docx",
    "xls",
    "xlsx",
    "ppt",
    "pptx",
    "mp4",
    "webm",
  ]),
} as const;
