import type { Metadata } from "next";
import "@/app/pulse-work.css";
import { buildMetadata } from "@/lib/seo";
import { WorkIndexPage } from "@/components/pulse/work/WorkIndexPage";
import { pageFrame } from "@/content/platform";

export const metadata: Metadata = buildMetadata({
  title: "Our work",
  description: pageFrame.work,
  path: "/work",
});

export default function WorkPage() {
  return <WorkIndexPage />;
}
