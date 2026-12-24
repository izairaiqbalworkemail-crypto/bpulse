import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { ladder } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { Landing } from "@/components/pulse/landing2/Landing";

export const metadata: Metadata = buildMetadata({
  title: "Software engineering studio for web, mobile and AI",
  description:
    "Launch a product, unblock a release or move an AI feature into a real workflow with bpulse, a product engineering studio in Lahore.",
  path: "/",
  image: "/bpulse-brand/identity/bpulse-social-card-1200x630.png",
});

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value])
      query.append(key, item);
  }
  const text = query.toString();

  const now = new Date();
  const offer = activeOffer(now);
  const endLabel = offer ? offerEndLabel(offer) : "";

  return (
    <Landing
      initialSearch={text ? "?" + text : ""}
      offerLine={offer ? `${offer.headline} until ${endLabel}.` : null}
      offer={
        offer && {
          percent: offer.percent,
          endLabel,
          prices: Object.fromEntries(ladder.map((rung) => [rung.id, offerPrice(rung.id, now)])),
        }
      }
    />
  );
}
