// Hand-written companions to the generated client: multipart uploads with
// progress, and the authorized download URL. The generated client covers the
// JSON surface; these two shapes cannot be expressed there.
import type { Document } from "./schema";
import { ApiError } from "./client";

export type UploadProgress = (sentBytes: number, totalBytes: number) => void;

export type UploadDocumentInput = {
  /** Project id for a new document, document id for a new version. */
  targetId: string;
  isVersion?: boolean;
  file: File;
  title?: string;
  category?: string;
  org?: string;
  /** Studio uploads keep the admin routes. Client uploads use the participant routes. */
  studio?: boolean;
  conversationId?: string;
  onProgress?: UploadProgress;
  signal?: AbortSignal;
};

/**
 * Uploads one file as multipart/form-data over XMLHttpRequest, which is the
 * only way to observe upload progress. Resolves with the document.
 */
export function uploadDocument(input: UploadDocumentInput): Promise<Document> {
  const studio = input.studio ?? Boolean(input.org);
  const path = input.isVersion
    ? studio
      ? `/api/v1/admin/documents/${encodeURIComponent(input.targetId)}/versions`
      : `/api/v1/documents/${encodeURIComponent(input.targetId)}/versions`
    : studio
      ? `/api/v1/admin/projects/${encodeURIComponent(input.targetId)}/documents`
      : `/api/v1/projects/${encodeURIComponent(input.targetId)}/documents`;
  const url = input.org ? `${path}?org=${encodeURIComponent(input.org)}` : path;

  const form = new FormData();
  if (input.title) form.append("title", input.title);
  if (input.category) form.append("category", input.category);
  if (input.conversationId) form.append("conversation", input.conversationId);
  form.append("file", input.file, input.file.name);

  return new Promise<Document>((resolvePromise, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) input.onProgress?.(event.loaded, event.total);
    };
    xhr.onerror = () => reject(new ApiError(0, { detail: "The upload did not reach the server." }));
    xhr.onabort = () => reject(new ApiError(0, { detail: "The upload was cancelled." }));
    xhr.onload = () => {
      const body = xhr.response as { document?: Document } & {
        title?: string;
        detail?: string;
        code?: string;
      };
      if (xhr.status >= 200 && xhr.status < 300 && body?.document) {
        resolvePromise(body.document);
      } else {
        reject(new ApiError(xhr.status, body ?? {}));
      }
    };
    if (input.signal) {
      input.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    xhr.send(form);
  });
}

/** The authorized download URL for one version. Same-origin, cookie-authed. */
export function documentDownloadUrl(
  documentId: string,
  versionId: string,
  options: { org?: string; inline?: boolean } = {},
): string {
  const base = `/api/v1/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}/download`;
  const params = new URLSearchParams();
  if (options.org) params.set("org", options.org);
  if (options.inline) params.set("disposition", "inline");
  const suffix = params.size > 0 ? `?${params.toString()}` : "";
  return base + suffix;
}
