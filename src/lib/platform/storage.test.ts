import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  DOCUMENT_LIMITS,
  documentKey,
  extensionOf,
  getObject,
  putObject,
  removeObject,
} from "./storage";

/**
 * Private document storage: key safety, extension policy and a round trip in a
 * temporary directory. No database is involved.
 */
describe("Mission 005 — document storage", () => {
  let dir: string;
  const engagementId = "11111111-1111-4111-8111-111111111111";

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "bpulse-docs-"));
    process.env.DOCUMENT_STORAGE_DIR = dir;
  });

  afterAll(async () => {
    delete process.env.DOCUMENT_STORAGE_DIR;
    await rm(dir, { recursive: true, force: true });
  });

  it("builds a key from the engagement and a generated name, never the client filename", () => {
    const key = documentKey(engagementId, "../../etc/passwd");
    expect(key.startsWith(`engagements/${engagementId}/`)).toBe(true);
    expect(key).not.toContain("..");
    expect(key).not.toContain("passwd");
  });

  it("keeps a safe extension and drops a dangerous one", () => {
    expect(extensionOf("brief.pdf")).toBe("pdf");
    expect(extensionOf("archive.tar.gz")).toBe("gz");
    expect(extensionOf("no-extension")).toBe("");
    expect(DOCUMENT_LIMITS.allowedExtensions.has("exe")).toBe(false);
    expect(DOCUMENT_LIMITS.allowedExtensions.has("pdf")).toBe(true);
  });

  it("refuses a key that escapes the storage root", async () => {
    await expect(putObject("../escape.txt", Buffer.from("x"))).rejects.toThrow();
    await expect(putObject("engagements/../../escape.txt", Buffer.from("x"))).rejects.toThrow();
    // A key outside the root reads nothing; it never escapes.
    expect(await getObject("/etc/passwd")).toBeNull();
  });

  it("stores and reads bytes back with a checksum", async () => {
    const key = documentKey(engagementId, "brief.pdf");
    const bytes = Buffer.from("%PDF-1.4 test");
    const { checksum } = await putObject(key, bytes);
    expect(checksum).toHaveLength(64);

    const stored = await getObject(key);
    expect(stored?.bytes.toString()).toBe("%PDF-1.4 test");
    expect(stored?.checksum).toBe(checksum);
  });

  it("returns null for a missing object and removes one cleanly", async () => {
    const key = documentKey(engagementId, "gone.txt");
    await putObject(key, Buffer.from("temporary"));
    await removeObject(key);
    expect(await getObject(key)).toBeNull();
    // Removing again is not an error.
    await expect(removeObject(key)).resolves.toBeUndefined();
  });

  it("rejects an invalid engagement id", () => {
    expect(() => documentKey("not-a-uuid", "a.pdf")).toThrow();
  });
});
