import type { Metadata } from "next";
import { ladder } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { seoCopy } from "@/content/seo-copy";
import { reviewLine } from "@/components/pulse/landing3/copy";
import { Ladder } from "@/components/pulse/landing3/Ladder";
import { Landing3 } from "@/components/pulse/landing3/Landing3";
import { Products } from "@/components/pulse/landing3/Products";
import { Facts, Stage } from "@/components/pulse/landing3/Stage";
import { Steps } from "@/components/pulse/landing3/Steps";
import { Team } from "@/components/pulse/landing3/Team";

/* A preview for the owner. Not indexed, not in the sitemap. */
export const metadata: Metadata = {
  title: "Homepage preview",
  robots: { index: false, follow: false },
};

export default async function PreviewHome({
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
  const prices = offer
    ? Object.fromEntries(ladder.map((rung) => [rung.id, offerPrice(rung.id, now)]))
    : null;

  return (
    <Landing3
      initialSearch={text ? "?" + text : ""}
      kicker={seoCopy["/"].h1}
      review={reviewLine}
      offerLine={offer ? `${offer.headline} until ${endLabel}.` : null}
      stage={<Stage prices={prices} />}
      facts={<Facts />}
      proof={<Products />}
      people={<Team />}
      steps={<Steps />}
      prices={<Ladder offer={offer && prices ? { percent: offer.percent, endLabel, prices } : null} />}
    />
  );
}
