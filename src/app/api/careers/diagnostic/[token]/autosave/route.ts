import { candidateAction } from "@/lib/careers/candidate";
export function POST(req: Request) {
  return candidateAction(req, "autosave");
}
