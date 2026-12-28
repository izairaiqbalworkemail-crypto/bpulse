import { execFile } from "node:child_process";
import sharp from "sharp";

import type { ProjectDocument } from "@/lib/db/schema";
import {
  DOCUMENT_LIMITS,
  extensionOf,
  getObject,
  localDocumentStorage,
} from "./storage";

const images = new Map([
  ["png", "png"],
  ["jpeg", "jpeg"],
  ["jpg", "jpeg"],
  ["webp", "webp"],
]);

function image(bytes: Buffer) {
  return sharp(bytes, { limitInputPixels: 24_000_000, failOn: "warning" });
}

/** Ignore the browser's declared MIME type. Only decoded raster images can be embedded. */
export async function documentMime(name: string, bytes: Buffer) {
  const ext = extensionOf(name);
  if (
    !bytes.length ||
    bytes.length > DOCUMENT_LIMITS.maxBytes ||
    !DOCUMENT_LIMITS.allowedExtensions.has(ext)
  )
    return null;
  if (images.has(ext) || ext === "gif") {
    try {
      const input = image(bytes);
      const { format, pages } = await input.metadata();
      if (
        format !== (images.get(ext) ?? "gif") ||
        (ext !== "gif" && (pages ?? 1) > 1)
      )
        return null;
      await input
        .resize({ width: 32, withoutEnlargement: true })
        .png()
        .toBuffer();
      return "image/" + format;
    } catch {
      return null;
    }
  }
  const prefix = bytes.subarray(0, 8).toString("hex");
  if (ext === "pdf")
    return prefix.startsWith("255044462d") ? "application/pdf" : null;
  if (ext === "mp4") return prefix.endsWith("66747970") ? "video/mp4" : null;
  if (ext === "webm")
    return prefix.startsWith("1a45dfa3") ? "video/webm" : null;
  if (["doc", "xls", "ppt"].includes(ext)) {
    return prefix === "d0cf11e0a1b11ae1" ? "application/octet-stream" : null;
  }
  if (["zip", "docx", "xlsx", "pptx"].includes(ext)) {
    if (!prefix.startsWith("504b0304")) return null;
    if (ext !== "zip" && !bytes.includes("[Content_Types].xml")) return null;
    return ext === "zip" ? "application/zip" : "application/octet-stream";
  }
  if (bytes.includes(0)) return null;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (ext === "json") JSON.parse(text);
    if (ext === "svg" && !/<svg[\s>]/i.test(text)) return null;
    return "text/plain";
  } catch {
    return null;
  }
}

/** The scanner gets the exact bytes being cleared. Failure or timeout leaves them quarantined. */
export async function checkScan(
  bytes: Buffer
): Promise<"manual" | "clean" | "blocked"> {
  const binary = process.env.DOCUMENT_CLAMSCAN_PATH;
  if (!binary) return localDocumentStorage() ? "manual" : "blocked";
  if (!binary.startsWith("/")) return "blocked";
  return new Promise((resolve) => {
    const child = execFile(
      binary,
      [
        "--no-summary",
        "--alert-encrypted=yes",
        "--alert-exceeds-max=yes",
        "--fail-if-cvd-older-than=7",
        "-",
      ],
      { timeout: 30_000, maxBuffer: 8192 },
      (error, stdout) => {
        resolve(!error && stdout.trim() === "stdin: OK" ? "clean" : "blocked");
      }
    );
    child.stdin?.on("error", () => resolve("blocked"));
    child.stdin?.end(bytes);
  });
}

export async function verifiedDocument(document: ProjectDocument) {
  if (!document.storageKey.startsWith(`engagements/${document.engagementId}/`))
    return null;
  const object = await getObject(document.storageKey);
  return object &&
    object.checksum === document.checksum &&
    object.bytes.byteLength === document.byteSize
    ? object
    : null;
}

export async function documentResponse(
  document: ProjectDocument,
  preview: boolean
) {
  const object = await verifiedDocument(document);
  if (!object) return new Response("File unavailable.", { status: 503 });
  const name =
    document.name.replace(/[^\x20-\x7e]|["/\\]/g, "_").slice(0, 180) ||
    "document";
  const headers = {
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
    "cross-origin-resource-policy": "same-origin",
    "content-security-policy": "default-src 'none'; sandbox",
  };

  if (preview) {
    const format = images.get(extensionOf(document.name));
    if (format && document.mimeType === "image/" + format) {
      try {
        const input = image(object.bytes);
        if ((await input.metadata()).format === format) {
          const bytes = await input
            .rotate()
            .resize({
              width: 1800,
              height: 1800,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 90 })
            .toBuffer();
          return new Response(new Uint8Array(bytes), {
            headers: {
              ...headers,
              "content-type": "image/webp",
              "content-disposition": "inline",
            },
          });
        }
      } catch {
        // Never fall back to streaming the untrusted original inline.
      }
    }
    return new Response("No preview available.", { status: 415 });
  }
  return new Response(new Uint8Array(object.bytes), {
    headers: {
      ...headers,
      "content-type": "application/octet-stream",
      "content-length": String(object.bytes.byteLength),
      "content-disposition": `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(document.name)}`,
    },
  });
}
