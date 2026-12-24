import { pageCard } from "@/lib/social-card";
import { seoCopy } from "@/content/seo-copy";

export const alt = seoCopy["/second-chair"].title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
/** The launch offer has an end date, so the price shown is refreshed hourly. */
export const revalidate = 3600;

export default function SocialImage() {
  return pageCard("/second-chair");
}
