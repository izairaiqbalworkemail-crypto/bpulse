import type { Metadata } from "next";
import { metadataFor } from "@/content/seo-copy";
import { ladder } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { Landing } from "@/components/pulse/landing2/Landing";

export const metadata: Metadata = metadataFor("/");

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
