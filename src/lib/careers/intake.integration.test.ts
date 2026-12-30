import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { it, expect } from "vitest";
import { getDb } from "@/lib/db";
import { createApplicationData } from "./intake";

const local =
  process.env.RUN_INTEGRATION_TESTS === "true" &&
  /^postgres(ql)?:\/\/([^/]*@)?(127\.0\.0\.1|localhost)[:/]/.test(
    process.env.DATABASE_URL || ""
  );
it.skipIf(!local)(
  "serializes concurrent applications and enqueues a single private receipt",
  async () => {
    const db = getDb(),
      roleId = randomUUID();
    const fields = {
      roleId,
      name: "Test fixture",
      email: roleId + "@example.test",
      link: "",
      detail: "First application.",
    };
    await db.execute(
      sql`insert into roles(id,title,pod,location,band,summary,status) values (${roleId},'Local test','Fixture','Fixture','Test','Fixture','paused')`
    );
    try {
      expect(await createApplicationData(fields)).toBe(false);
      await db.execute(sql`update roles set status='open' where id=${roleId}`);
      expect(
        await Promise.all(
          Array.from({ length: 10 }, () => createApplicationData(fields))
        )
      ).toEqual(Array(10).fill(true));
      await createApplicationData({ ...fields, detail: "Do not replace." });
      const rows =
        await db.execute(sql`select a.introduction,e.outcome,m.kind,m.state from applications a
 left join gate_events e on e.application_id=a.id left join career_messages m on m.application_id=a.id where a.role_id=${roleId}`);
      expect([...rows]).toEqual([
        {
          introduction: fields.detail,
          outcome: "applied",
          kind: "received",
          state: "queued",
        },
      ]);
      await db.execute(
        sql`update roles set status='closed' where id=${roleId}`
      );
      expect(await createApplicationData(fields)).toBe(false);
    } finally {
      await db.transaction(async (tx) => {
        await tx.execute(
          sql`delete from career_messages where application_id in (select id from applications where role_id=${roleId})`
        );
        await tx.execute(
          sql`delete from gate_events where application_id in (select id from applications where role_id=${roleId})`
        );
        await tx.execute(sql`delete from applications where role_id=${roleId}`);
        await tx.execute(sql`delete from roles where id=${roleId}`);
      });
    }
  }
);
