import { acceptEnquiry } from "@/lib/intake/enquiry";

export const runtime = "nodejs";

export function POST(request: Request) {
  return acceptEnquiry(request, "match-email");
}
