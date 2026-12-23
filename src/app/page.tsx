import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { HomePage } from "@/components/pulse/HomePage";

export const metadata: Metadata = buildMetadata({
  title: "Software engineering studio for web, mobile and AI",
  description:
    "Launch a product, unblock a release or move an AI feature into a real workflow with bpulse, a product engineering studio in Lahore.",
  path: "/",
  image: "/bpulse-brand/identity/bpulse-social-card-1200x630.png",
});

export default function Home() {
  return <HomePage />;
}
