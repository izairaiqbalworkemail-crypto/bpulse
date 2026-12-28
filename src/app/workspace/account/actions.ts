"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { notificationPreferences, workspaceClients } from "@/lib/db/schema";
import { currentClient } from "@/lib/workspace/security";
import { emailOptions } from "./preferences";

export async function saveAccount(clientId: string, section: "profile" | "preferences", data: FormData) {
  const client = await currentClient();
  if (!client || client.id !== clientId) return { error: "Sign in again before saving changes." };
  if (section === "profile") {
    const value = data.get("displayName");
    const name = typeof value === "string" ? value.trim().replace(/\s+/gu, " ") : "";
    if (!name || name.length > 100 || /\p{Cc}/u.test(name)) {
      return { error: "Enter a name between 1 and 100 characters." };
    }
    await getDb()
      .update(workspaceClients)
      .set({ displayName: name })
      .where(eq(workspaceClients.id, client.id));
  } else if (section === "preferences") {
    await getDb()
      .insert(notificationPreferences)
      .values(emailOptions.map(([kind]) => ({ clientId: client.id, kind, enabled: data.get(kind) === "on" })))
      .onConflictDoUpdate({
        target: [notificationPreferences.clientId, notificationPreferences.kind],
        set: { enabled: sql`excluded.enabled`, updatedAt: new Date() },
      });
  } else {
    return { error: "Choose a valid account section." };
  }
  revalidatePath("/workspace", "layout");
  return { message: section === "profile" ? "Profile saved." : "Email preferences saved." };
}
