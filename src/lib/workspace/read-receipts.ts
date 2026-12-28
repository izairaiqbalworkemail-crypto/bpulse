"use server";

import { headers } from "next/headers";
import { markStaffRead } from "@/lib/admin/conversation";
import { readSessionFromCookieHeader } from "@/lib/security/studio-auth";
import { markConversationReadByClient } from "./conversation";
import { currentClient } from "./security";

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export async function acknowledgeMessages(
  audience: "staff" | "client",
  submissionId: string,
  messageIds: string[],
) {
  if (!uuid.test(submissionId) || !Array.isArray(messageIds) || !messageIds.length ||
      messageIds.length > 100 || !messageIds.every(id => typeof id === "string" && uuid.test(id))) return false;

  if (audience === "staff") {
    if (!readSessionFromCookieHeader((await headers()).get("cookie"))) return false;
    await markStaffRead(submissionId, messageIds);
  } else {
    const client = await currentClient();
    if (!client) return false;
    await markConversationReadByClient(client.id, submissionId, messageIds);
  }
  return true;
}
