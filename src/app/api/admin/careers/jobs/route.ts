import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { auditLog } from "@/db/schema/ops";
import {
  readSessionFromRequest,
  studioNotFound,
} from "@/lib/security/studio-auth";
import { permissions } from "@/lib/careers/staff";
import { allowedPost } from "@/lib/careers/access";
import { ensure, Invalid } from "@/lib/careers/records";
import { textField, validDay } from "@/lib/careers/repo";
import { statuses, type Profile } from "@/lib/careers/roles";

export async function POST(req: Request) {
  const session = readSessionFromRequest(req);
  if (!session || !permissions(session.email).owner || !allowedPost(req))
    return studioNotFound();
  try {
    const b = await req.json().catch(() => null);
    ensure(b && b.confirm === "yes");
    const id = b.id ? textField(b, "id", 128) : crypto.randomUUID();
    const status = textField(b, "status", 12),
      title = textField(b, "title", 100),
      pod = textField(b, "pod", 80),
      location = textField(b, "location", 150),
      band = textField(b, "band", 100),
      summary = textField(b, "summary", 500);
    ensure(Object.hasOwn(statuses, status));
    const p: Profile = {};
    for (const key of [
      "employment",
      "hours",
      "country",
      "seniority",
      "published",
      "closes",
      "responsibilities",
      "required",
      "preferred",
      "team",
    ] as const)
      if (b[key])
        p[key] = textField(
          b,
          key,
          key === "published" || key === "closes" ? 10 : 1000
        );
    ensure(
      !p.employment ||
        [
          "FULL_TIME",
          "PART_TIME",
          "CONTRACTOR",
          "INTERN",
          "TEMPORARY",
          "OTHER",
        ].includes(p.employment)
    );
    ensure(
      (!p.published || validDay(p.published)) &&
        (!p.closes || validDay(p.closes)),
      "Check dates."
    );
    await getDb().transaction(async (tx) => {
      const [old] = await tx.execute<{ status: string; profile: Profile }>(
        sql`select status,profile from roles where id=${id} for update`
      );
      if (b.id) ensure(old);
      if (old?.profile.published) p.published = old.profile.published;
      if (status === "open" && !p.published && !old)
        p.published = new Date().toISOString().slice(0, 10);
      ensure(
        !p.closes || !p.published || p.closes >= p.published,
        "Closing date must follow publication."
      );
      if (status === "open" && id !== "fd-001")
        ensure(
          p.published &&
            p.employment &&
            p.team &&
            p.required &&
            p.preferred &&
            p.hours &&
            p.seniority &&
            p.responsibilities,
          "Complete the job description and terms before publication."
        );
      await tx.execute(sql`insert into roles(id,status,title,pod,location,band,summary,profile)
 values (${id},${status},${title},${pod},${location},${band},${summary},${JSON.stringify(p)}::jsonb)
 on conflict(id) do update set status=excluded.status,title=excluded.title,pod=excluded.pod,location=excluded.location,band=excluded.band,summary=excluded.summary,profile=excluded.profile`);
      await tx
        .insert(auditLog)
        .values({
          actor: session.email,
          action: "careers.role." + status,
          target: id,
          metadata: { previous: old?.status, title, band },
        });
    });
    return Response.json({ ok: true, id });
  } catch (e) {
    return Response.json(
      { error: e instanceof Invalid ? e.message : "Couldn’t save this role." },
      { status: 400 }
    );
  }
}
