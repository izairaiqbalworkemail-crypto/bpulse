import "@/app/pulse-portfolios.css";
import "@/app/pulse-people.css";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { pageFrame } from "@/content/platform";
import { TeamIndex } from "@/components/pulse/people/TeamIndex";

export const metadata: Metadata = buildMetadata({
  title: "People",
  description: pageFrame.team,
  path: "/team",
});

export default function TeamPage() {
  return <TeamIndex />;
}
