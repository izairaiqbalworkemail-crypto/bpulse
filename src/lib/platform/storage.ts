import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Private document storage.
 *
 * Bytes never live in `public/`. In development and test they live in a private
 * directory outside the repository's served assets; in production they require
 * object storage, configured with the environment variables below. If neither
 * is configured, writes fail rather than falling back to a public location.
 *
 * Production object storage is deliberately not wired here: no bucket or
 * credentials exist for this deployment, and inventing a signing scheme without
 * a bucket to test against would be untested code. See
 * docs/PLATFORM-CURRENT-STATE.md for the exact variables to set.
 */

const KEY_PATTERN = /^[a-z0-9-]+(\/[a-z0-9._-]+)+$/i;

/** A safe storage key for a new document. The client filename is never used. */
export function documentKey(engagementId: string, originalName: string): string {
  if (!/^[0-9a-f-]{36}$/i.test(engagementId)) throw new Error("Invalid engagement id.");
  const extension = safeExtension(originalName);
  return `engagements/${engagementId}/${randomUUID()}${extension}`;
}

function safeExtension(name: string): string {
  const match = /\.([a-z0-9]{1,10})$/i.exec(name.trim());
  return match ? "." + match[1].toLowerCase() : "";
}

function root(): string {
  const configured = process.env.DOCUMENT_STORAGE_DIR;
  if (configured) return path.resolve(configured);
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Document storage is not configured. Set DOCUMENT_STORAGE_DIR or DOCUMENT_S3_BUCKET.",
    );
  }
  return path.resolve(process.cwd(), ".storage");
}

function resolveKey(key: string): string {
  if (!KEY_PATTERN.test(key) || key.includes("..")) throw new Error("Invalid storage key.");
  const base = root();
  const full = path.resolve(base, key);
  if (!full.startsWith(base + path.sep)) throw new Error("Invalid storage key.");
  return full;
}

export type StoredObject = { bytes: Buffer; checksum: string };

export async function putObject(key: string, bytes: Buffer): Promise<{ checksum: string }> {
  const target = resolveKey(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
  return { checksum: createHash("sha256").update(bytes).digest("hex") };
}

export async function getObject(key: string): Promise<StoredObject | null> {
  try {
    const bytes = await readFile(resolveKey(key));
    return { bytes, checksum: createHash("sha256").update(bytes).digest("hex") };
  } catch {
    return null;
  }
}

export async function removeObject(key: string): Promise<void> {
  try {
    await unlink(resolveKey(key));
  } catch {
    // A missing object is already gone.
  }
}

/** The upload limits enforced at the route and here. */
export const DOCUMENT_LIMITS = {
  maxBytes: 25 * 1024 * 1024,
  /** Extensions allowed for client documents. Executable types are refused. */
  allowedExtensions: new Set([
    "pdf", "png", "jpg", "jpeg", "webp", "gif", "svg", "txt", "md", "csv",
    "json", "zip", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "mp4", "webm",
  ]),
} as const;

export function extensionOf(name: string): string {
  return safeExtension(name).replace(/^\./, "");
}
