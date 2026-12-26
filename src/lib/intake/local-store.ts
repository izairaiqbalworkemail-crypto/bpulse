import { mkdir, appendFile, readFile } from "node:fs/promises";
import path from "node:path";

export type LocalSubmission = {
  id: string;
  type: string;
  source?: string | null;
  email?: string | null;
  payload: Record<string, unknown>;
  requestId: string;
  savedAt: string;
};

/**
 * Local-dev desk. Writes one JSONL row so the Check works before
 * Neon and Resend are connected.
 *
 * Dev-only by design: a serverless disk is wiped between instances, so a write
 * here is not storage. Production falls back to email instead, and refuses to
 * report success when nothing durable holds the brief.
 */
export async function saveLocalSubmission(
  row: Omit<LocalSubmission, "savedAt">,
): Promise<string> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("saveLocalSubmission is dev-only; production has no local disk");
  }
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  const record: LocalSubmission = {
    ...row,
    savedAt: new Date().toISOString(),
  };
  await appendFile(
    path.join(dir, "submissions.jsonl"),
    `${JSON.stringify(record)}\n`,
    "utf8",
  );
  return record.id;
}

/**
 * Local-dev lookup for the conversion claim. Production reads the database;
 * this only exists so the same flow can be exercised without Neon.
 */
export async function findLocalSubmission(id: string): Promise<boolean> {
  return Boolean(await findLocalSubmissionRecord(id));
}

export async function findLocalSubmissionRecord(
  id: string,
): Promise<LocalSubmission | null> {
  try {
    const text = await readFile(
      path.join(process.cwd(), ".data", "submissions.jsonl"),
      "utf8",
    );
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      try {
        const row = JSON.parse(line) as LocalSubmission;
        if (row.id === id) return row;
      } catch {
        continue;
      }
    }
    return null;
  } catch {
    return null;
  }
}
