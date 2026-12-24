import { pageCard } from "@/lib/social-card";
import { seoCopy } from "@/content/seo-copy";

export const alt = seoCopy["/tools/build-vs-buy"].title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialImage() {
  return pageCard("/tools/build-vs-buy");
}