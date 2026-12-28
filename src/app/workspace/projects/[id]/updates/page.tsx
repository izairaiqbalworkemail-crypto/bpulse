import { ProjectCollection } from "@/components/workspace/ProjectCollection";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { JournalEntry } from "@/components/workspace/JournalEntry";
import { ProjectQuestion } from "@/components/workspace/ProjectQuestion";
import { currentClient } from "@/lib/workspace/security";
import { getProjectUpdates } from "@/lib/platform/queries";
import { getDb } from "@/lib/db";
import { engagementEngineers, milestones } from "@/lib/db/schema";
import Access from "../../../Access";
import styles from "@/components/workspace/journal.module.css";

export const dynamic = "force-dynamic";

export default async function UpdatesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await currentClient();
  if (!client) return <Access />;

  const { id } = await params;
  const data = await getProjectUpdates(client.id, id);
  if (!data) notFound();

  const { engagement, updates } = data;
  const [team, roadmap] = await Promise.all([
    getDb()
      .select()
      .from(engagementEngineers)
      .where(eq(engagementEngineers.engagementId, id)),
    getDb()
      .select({ id: milestones.id, title: milestones.title })
      .from(milestones)
      .where(eq(milestones.engagementId, id)),
  ]);

  return (
    <section>
      {updates.length ? (
        <div className={styles.feed}>
          <ProjectCollection
            kind="updates"
            entries={updates.map((update) => ({
              id: update.id,
              name: update.title,
              category: update.engineerName || "The studio",
              keywords: [
                update.changed,
                update.clientCanTest,
                update.nextStep,
                roadmap.find((m) => m.id === update.milestoneId)?.title,
              ].join(" "),
              content: (
                <JournalEntry
                  key={update.id}
                  update={update}
                  engineer={team.find(
                    (member) => member.name === update.engineerName
                  )}
                  milestone={roadmap.find(
                    (item) => item.id === update.milestoneId
                  )}
                  timeZone={engagement.timeZone}
                >
                  <ProjectQuestion engagementId={id} context={update.title} />
                </JournalEntry>
              ),
            }))}
          />
        </div>
      ) : (
        <p className={styles.empty}>
          Your team’s first update will appear here when there’s work to share.
        </p>
      )}
    </section>
  );
}
