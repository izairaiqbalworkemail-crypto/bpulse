import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import {
  afterAll,
  beforeAll,
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { ProjectDocument } from "@/lib/db/schema";
import {
  checkScan,
  documentMime,
  documentResponse,
  verifiedDocument,
} from "./document-content";
import {
  DOCUMENT_LIMITS,
  documentKey,
  localDocumentStorage,
  putObject,
  getObject,
  removeObject,
} from "./storage";

describe("Private project assets", () => {
  let dir: string;
  let png: Buffer;
  const engagementId = randomUUID();
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "bpulse-private-"));
    png = await sharp({
      create: { width: 40, height: 25, channels: 3, background: "#fff" },
    })
      .png()
      .toBuffer();
  });
  beforeEach(() => {
    vi.stubEnv("DOCUMENT_STORAGE_DIR", dir);
    vi.stubEnv("DOCUMENT_STORAGE_ADAPTER", undefined);
    vi.stubEnv("DOCUMENT_CLAMSCAN_PATH", undefined);
    vi.stubEnv("VERCEL", undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  afterAll(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  async function save(name: string, bytes: Buffer): Promise<ProjectDocument> {
    const storageKey = documentKey(engagementId, name);
    const { checksum } = await putObject(storageKey, bytes);
    return {
      id: randomUUID(),
      engagementId,
      name,
      storageKey,
      checksum,
      byteSize: bytes.byteLength,
      mimeType: (await documentMime(name, bytes))!,
      version: 1,
      status: "available",
      category: "design",
      deliverableId: null,
      uploadedBy: null,
      createdAt: new Date(),
      revokedAt: null,
    };
  }

  it("decodes images and refuses mislabeled or malformed bytes", async () => {
    expect(await documentMime("screen.PNG", png)).toBe("image/png");
    expect(await documentMime("screen.jpg", png)).toBeNull();
    expect(await documentMime("bad.png", Buffer.from("<svg/>"))).toBeNull();
    expect(await documentMime("bad.webp", png.subarray(0, 9))).toBeNull();
    expect(await documentMime("bad.zip", Buffer.from("MZ"))).toBeNull();
    expect(await documentMime("bad.exe", png)).toBeNull();
    expect(await documentMime("bad.json", Buffer.from("{"))).toBeNull();
  });

  it("rejects oversized and empty files before storage", async () => {
    const key = documentKey(engagementId, "oversized.bin");
    await expect(
      putObject(key, Buffer.alloc(DOCUMENT_LIMITS.maxBytes + 1))
    ).rejects.toThrow();
    await expect(putObject(key, Buffer.alloc(0))).rejects.toThrow();
    expect(await getObject(key)).toBeNull();
  });

  it("re-encodes previews and keeps downloads private and immutable", async () => {
    const file = await save("résumé.png", png);
    const response = await documentResponse(file, true);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("cross-origin-resource-policy")).toBe(
      "same-origin"
    );
    expect(
      (await sharp(Buffer.from(await response.arrayBuffer())).metadata()).format
    ).toBe("webp");
    const download = await documentResponse(file, false);
    expect(download.headers.get("content-disposition")).toContain(
      "attachment;"
    );
    expect(Buffer.from(await download.arrayBuffer())).toEqual(png);
    await expect(
      putObject(file.storageKey, Buffer.from("other"))
    ).rejects.toThrow();
  });

  it("rejects inline text, checksum failures, other projects and missing bytes", async () => {
    const file = await save("manual.txt", Buffer.from("private"));
    expect((await documentResponse(file, true)).status).toBe(415);
    expect(
      await verifiedDocument({ ...file, engagementId: randomUUID() })
    ).toBeNull();
    expect(await verifiedDocument({ ...file, checksum: "other" })).toBeNull();
    await removeObject(file.storageKey);
    expect((await documentResponse(file, false)).status).toBe(503);
  });

  it("requires private storage and a working scanner in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(localDocumentStorage()).toBe(false);
    await expect(
      putObject(documentKey(engagementId, "a.png"), png)
    ).rejects.toThrow();
    expect(await checkScan(png)).toBe("blocked");
    vi.stubEnv("DOCUMENT_CLAMSCAN_PATH", "/missing/scanner");
    expect(await checkScan(png)).toBe("blocked");
    vi.stubEnv("DOCUMENT_STORAGE_ADAPTER", "local-test");
    vi.stubEnv("DATABASE_URL", "postgres://example.invalid/test");
    expect(localDocumentStorage()).toBe(false);
  });

  it("never sends the object to a public bucket or follows redirects", async () => {
    vi.stubEnv("DOCUMENT_STORAGE_ADAPTER", "supabase");
    vi.stubEnv("DOCUMENT_STORAGE_BUCKET", "private-test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://fixture.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "isolated-test");
    const request = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ public: true }))
      .mockResolvedValueOnce(Response.json({ public: false }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", request);
    const key = documentKey(engagementId, "a.png");
    await expect(putObject(key, png)).rejects.toThrow("Private bucket");
    expect(request).toHaveBeenCalledTimes(1);
    await expect(putObject(key, png)).rejects.toThrow(
      "Private storage request failed"
    );
    expect(request).toHaveBeenCalledTimes(3);
    expect(request.mock.calls[2][1]).toMatchObject({
      method: "POST",
      cache: "no-store",
      redirect: "error",
    });
  });
});
