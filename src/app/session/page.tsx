import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { ServiceJsonLd } from "@/lib/JsonLd";
import { BriefIntake } from "@/components/intake/BriefIntake";
import { Arrow, InOut, OfferTop, Room, Sits } from "@/components/pulse/engage/parts";
import { ladder, money } from "@/content/ladder";
import { offer } from "@/content/offer";
import { pageFrame } from "@/content/platform";
import { sessionPage } from "@/content/slice";

export const metadata: Metadata = buildMetadata({
  title: "The Session",
  description: pageFrame.session,
  path: "/session",
});

const row = ladder.find((item) => item.id === "session")!;

export default function SessionPage() {
  const [not, ...notRest] = sessionPage.not.split(". ");

  return (
    <div className="bp-page bpe">
      <ServiceJsonLd
        name={offer.session.name}
        description={offer.session.description}
        price={offer.session.price}
      />

      <OfferTop
        name={row.name}
        tone="mint"
        title={
          <>
            Ninety minutes. <em>A written scope.</em>
          </>
        }
        lede={sessionPage.dek}
        price={row.price}
        meter={row.meter}
        credit={row.credit}
      >
        <Link href="#intake" className="bp-btn bp-btn-pulse">
          Reserve my Session
          <Arrow />
        </Link>
        <Link href="/pricing" className="bp-link">
          Every published price
        </Link>
      </OfferTop>

      <section className="bpe-sec bpe-tight" aria-label="What is in the Session">
        <div className="bp-shell">
          <p className="bpe-callout bpe-callout-lg">
            <b>{not}.</b> {notRest.join(". ")}
          </p>
          <InOut
            inLabel="What is in"
            inLines={sessionPage.in}
            outLabel="What is not"
            outLines={sessionPage.out}
            foot={
              <>
                If you only need the written read, start with{" "}
                <Link href="/read" className="bpe-inline">
                  the Read
                </Link>
                . Free. One business day.
              </>
            }
          />
        </div>
      </section>

      <Room
        title={`${money(offer.session.price)}. Credited in 30 days.`}
        dek="Write what is stuck. A person replies within one business day."
        foot={<Sits here="session" />}
      >
        <BriefIntake type="start" source="session" />
      </Room>
    </div>
  );
}
