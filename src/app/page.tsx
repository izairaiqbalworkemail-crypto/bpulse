import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { HomePage } from "@/components/pulse/HomePage";

export const metadata: Metadata = buildMetadata({
  title: "Great products begin with the right people",
  description:
    "Breakthrough Pulse is an independent engineering studio in Lahore building AI, web and mobile products with people who take ownership. Meet the engineers, explore the work, start a project.",
  path: "/",
  image: "/bpulse-brand/identity/bpulse-social-card-1200x630.png",
});

export default function Home() {
  return <HomePage />;
}