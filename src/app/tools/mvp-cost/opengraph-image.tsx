import { pageCard } from "@/lib/social-card";
import { seoCopy } from "@/content/seo-copy";

export const alt = seoCopy["/tools/mvp-cost"].title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default function SocialImage() {
  return pageCard("/tools/mvp-cost");
}