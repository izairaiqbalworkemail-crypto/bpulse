import { cache } from "react";
import { projectThread } from "@/lib/platform/queries";
import { currentClient } from "@/lib/workspace/security";
import { QuestionLink } from "./QuestionLink";

const threadFor = cache(async (id: string) => {
  const client = await currentClient();
  return client && projectThread(client.id, id);
});

export async function ProjectQuestion({
  engagementId,
  context,
  label = "Ask a question",
}: {
  engagementId: string;
  context: string;
  label?: string;
}) {
  const thread = await threadFor(engagementId);
  return <QuestionLink thread={thread} context={context} label={label} />;
}
