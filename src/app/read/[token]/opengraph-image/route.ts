import { redirect } from "next/navigation";
import { brand } from "@/config/brand";

// Old image URLs must remain safe even when fetched directly by a preview bot.
export function GET() {
  redirect(brand.ogImage);
}
