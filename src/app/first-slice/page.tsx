import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQPageJsonLd, ServiceJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { BriefIntake } from "@/components/intake/BriefIntake";
import { offerRow } from "@/components/pulse/engage/offers";
import { EngageHero } from "@/components/pulse/pricing2/engagement";
import { NoScriptLayout, Questions, Split } from "@/components/pulse/pricing2/parts";
import { SliceRow, SliceWheel } from "@/components/pulse/engage2/art";
import { StickyBar } from "@/components/pulse/engage2/client";
import {
  Block,
  FormBand,
  Fit,
  asCard,
  Page,
  Pills,
  Promise as Deliverable,
  Routes,
  type RouteItem,
} from "@/components/pulse/engage2/parts";
import { offer } from "@/content/offer";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { slicePage } from "@/content/slice";

export const metadata: Metadata = metadataFor("/first-slice");

const row = offerRow("slice");
const check = offerRow("check");
const close = offerRow("close");
const copy = seoCopy["/first-slice"];
const action = { href: "#intake", label: "Start my First Slice" };

/* "A beginning, not a finish. If you need … the Close. If you need … the Check." */
const [beginning, finished, keep] = slicePage.honest.split(". ").map((part) => part.replace(/\.$/, "") + ".");
const next = "A next step, if you want one";
const routes: readonly RouteItem[] = [
  {
    id: "slice",
    label: "Make it real",
    title: beginning,
    body: row.body,
    tone: "mint",
    here: action,
  },
  {
    id: "close",
    label: "Finish the product",
    title: finished,
    body: `${close.body} ${close.credit}`,
    tone: "blue",
    next: { label: next, name: close.name, price: close.price, meter: close.meter, href: "/pricing" },
  },
  {
    id: "check",
    label: "Judge what exists",
    title: keep,
    body: `${check.body} ${check.credit}`,
    tone: "mist",
    next: { label: next, name: check.name, price: check.price, meter: check.meter, href: check.href },
  },
];

export default function FirstSlicePage() {
  return (
    <Page>
      <BreadcrumbJsonLd
        items={[
          { name: "Pricing", url: canonicalUrl("/pricing") },
          { name: "First release", url: canonicalUrl("/first-slice") },
        ]}
      />
      <ServiceJsonLd
        name={offer.slice.name}
        description={offer.slice.description}
        price={offer.slice.price}
        path="/first-slice"
        serviceType="MVP development: a fixed-price first release"
      />
      {copy.faq ? <FAQPageJsonLd items={copy.faq} /> : null}
      <NoScriptLayout />

      <EngageHero
        name={row.name}
        backHref="/pricing"
        tone="ink"
        title={
          <>
            One thing <em>that works.</em>
          </>
        }
        line={slicePage.dek}
        price={row.price}
        meter={row.meter}
        credit={row.credit}
        action={action}
      >
        <SliceRow />
      </EngageHero>

      <Block
        id="slice"
        ground="mist"
        title={
          <>
            One slice, <em>live.</em>
          </>
        }
        line="Not a mock-up and not a plan. A working part of your product."
      >
        <Deliverable figure={<SliceWheel />} items={slicePage.in} />
      </Block>

      <Block id="not" title="What it is not" line="Fixed price and fixed scope cut both ways.">
        <Fit
          cards={slicePage.out.map((text, index) => ({
            ...asCard(text),
            kind: "no" as const,
            tone: index === 0 ? ("coral" as const) : undefined,
          }))}
        />
      </Block>

      <Block id="fit" title="Is a slice your start?" line="Pick what you need. Each answer has a published price.">
        <Routes label="What you need" items={routes} />
      </Block>

      <Split id="questions" title="Before you start">
        <Questions items={(copy.faq ?? []).map((item) => ({ q: item.question, a: item.answer }))} />
      </Split>

      <FormBand
        title={
          <>
            Name the one thing <em>that has to work.</em>
          </>
        }
        line="Write it in a line or two. A person replies within one business day."
        aside={<Pills items={[row.meter, "Fixed price", "Fixed scope"]} />}
      >
        <BriefIntake type="start" source="first-slice" />
      </FormBand>
      <StickyBar href={action.href} label="Start" note={row.name} />
    </Page>
  );
}
