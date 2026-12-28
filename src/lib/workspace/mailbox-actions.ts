"use server";

import { currentClient } from "./security";
import {
  changeMark,
  messageMatches,
  writeDraft,
  type ClientDraft,
} from "./mailbox";
import { isUuid } from "@/lib/platform/access";
import { allowMailbox } from "@/lib/rate-limit";

async function viewer(scope: string) {
  const client = await currentClient();
  if (!client || !(await allowMailbox(scope + ":" + client.id))) return null;
  return client.id;
}

export async function searchMailbox(
  term: string,
  savedOnly: boolean,
  before?: string
) {
  if (before !== undefined && (typeof before !== "string" || !isUuid(before)))
    return null;
  if (
    typeof term !== "string" ||
    term.length > 120 ||
    typeof savedOnly !== "boolean" ||
    (!savedOnly && term.trim().length < 2)
  )
    return null;
  const id = await viewer("search");
  return id ? messageMatches(id, term.trim(), savedOnly, before) : null;
}

export async function markMessage(
  id: string,
  kind: "saved" | "acknowledged",
  value: boolean
) {
  if (
    typeof id !== "string" ||
    !isUuid(id) ||
    !["saved", "acknowledged"].includes(kind) ||
    typeof value !== "boolean"
  )
    return false;
  const clientId = await viewer("mark");
  return clientId ? changeMark(clientId, id, kind, value) : false;
}

export async function storeDraft(
  thread: string,
  draft: ClientDraft,
  previous?: ClientDraft | null
) {
  if (
    previous != null &&
    (previous.id !== draft?.id ||
      typeof previous.text !== "string" ||
      previous.text.length > 4000)
  )
    return false;
  if (
    typeof thread !== "string" ||
    !isUuid(thread) ||
    !draft ||
    typeof draft.id !== "string" ||
    !isUuid(draft.id) ||
    typeof draft.text !== "string" ||
    draft.text.length > 4000 ||
    (draft.replyTo !== null &&
      (typeof draft.replyTo !== "string" || !isUuid(draft.replyTo)))
  )
    return false;
  const clientId = await viewer("draft");
  return clientId ? writeDraft(clientId, thread, draft, previous) : false;
}
