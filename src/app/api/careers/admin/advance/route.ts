import { staffAction } from "@/lib/careers/repo";
export function POST(req: Request) {
  return staffAction(req, "advance");
}
