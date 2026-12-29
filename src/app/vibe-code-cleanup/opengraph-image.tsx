import { pageCard } from "@/lib/social-card";
import { seoCopy } from "@/content/seo-copy";

export const alt = seoCopy["/vibe-code-cleanup"].title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialImage() {
  return pageCard("/vibe-code-cleanup");
}
