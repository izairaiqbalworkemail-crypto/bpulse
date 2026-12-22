import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { ServiceJsonLd } from "@/lib/JsonLd";
import { BriefIntake } from "@/components/intake/BriefIntake";
import { Arrow, InOut, OfferTop, Room, Sits } from "@/components/pulse/engage/parts";
import { SliceFigure } from "@/components/pulse/engage/figures";
import { ladder, money } from "@/content/ladder";
import { offer } from "@/content/offer";
import { pageFrame } from "@/content/platform";
import { slicePage } from "@/content/slice";

export const metadata: Metadata = buildMetadata({
  title: "The First Slice",
  description: pageFrame.slice,
  path: "/first-slice",
});

const row = ladder.find((item) => item.id === "slice")!;

export default function FirstSlicePage() {
  const [honest, ...honestRest] = slicePage.honest.split(". ");

  return (
    <div className="bp-page bpe">
      <ServiceJsonLd
        name={offer.slice.name}
        description={offer.slice.description}
        price={offer.slice.price}
      />

      <OfferTop
        name={row.name}
        tone="coral"
        title={
          <>
            One thing <em>that works.</em>
          </>
        }
        lede={slicePage.dek}
        price={row.price}
        meter={row.meter}
        credit={row.credit}
        facts={["Fixed price", "Fixed scope"]}
      >
        <Link href="#intake" className="bp-btn bp-btn-pulse">
          Start my First Slice
          <Arrow />
        </Link>
        <Link href="/pricing" className="bp-link">
          Every published price
        </Link>
      </OfferTop>

      <section className="bpe-sec bpe-tight" aria-label="What a slice is">
        <div className="bp-shell">
          <div className="bpe-slice">
            <div className="bpe-slice-fig">
              <SliceFigure />
            </div>
            <div className="bpe-slice-say">
              <h2 className="bpe-h2">{honest}.</h2>
              <p className="bp-lede">
                {honestRest.join(". ")}{" "}
                <Link href="/check" className="bpe-inline">
                  The Check · {money(offer.check.price)}
                </Link>
              </p>
            </div>
          </div>
          <InOut
            inLabel="What is in"
            inLines={slicePage.in}
            outLabel="What it is not"
            outLines={slicePage.out}
          />
        </div>
      </section>

      <Room
        title={`${money(offer.slice.price)}. Two weeks.`}
        dek="A beginning, not a finish. Write the one thing that has to work."
        foot={<Sits here="slice" />}
      >
        <BriefIntake type="start" source="first-slice" />
      </Room>
    </div>
  );
}
