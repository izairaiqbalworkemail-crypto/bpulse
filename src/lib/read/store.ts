import { mkdir, appendFile, readFile } from "node:fs/promises";
import path from "node:path";
import { reads } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { PreliminaryRead } from "./types";
import { safeDbError } from "@/lib/intake/log-error";

function file() {
  return path.join(process.cwd(), ".data", "reads.jsonl");
}

async function appendLocal(row: PreliminaryRead) {
  await mkdir(path.dirname(file()), { recursive: true });
  await appendFile(file(), `${JSON.stringify(row)}\n`, "utf8");
}

async function readLocal(): Promise<PreliminaryRead[]> {
  try {
    const raw = await readFile(file(), "utf8");
    return raw
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as PreliminaryRead);
  } catch {
    return [];
  }
}

async function db() {
  if (!process.env.DATABASE_URL) return null;
  const { getDb } = await import("@/lib/db");
  return getDb();
}

export async function saveRead(row: PreliminaryRead): Promise<void> {
  const connection = await db();
  if (connection) {
    try {
      await connection.insert(reads).values({
        token: row.token,
        createdAt: new Date(row.preparedAt),
        source: row.source,
        email: row.answers.email ?? null,
        title: row.title,
        document: row,
      });
      return;
    } catch (error) {
      console.error("[read] database write failed", {
        message: safeDbError(error),
        stored: process.env.NODE_ENV === "production" ? "none" : "local",
      });
      // A read is only useful as a durable link, so production fails loudly
      // instead of handing back a token that will not resolve.
      if (process.env.NODE_ENV === "production") throw error;
    }
  }
  await appendLocal(row);
}

export async function getRead(token: string): Promise<PreliminaryRead | null> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const connection = await db();
  if (connection) {
    try {
      const [row] = await connection
        .select()
        .from(reads)
        .where(eq(reads.token, token))
        .limit(1);
      if (row) return row.document;
    } catch {
      // local
    }
  }
  const local = await readLocal();
  return local.find((row) => row.token === token) ?? null;
}
