import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQPageJsonLd, ServiceJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { BriefIntake } from "@/components/intake/BriefIntake";
import { offerRow } from "@/components/pulse/engage/offers";
import { EngageHero } from "@/components/pulse/pricing2/engagement";
import { NoScriptLayout, Questions, Split } from "@/components/pulse/pricing2/parts";
import { Credit, ScopeSheet, SessionStrip } from "@/components/pulse/engage2/art";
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
import { sessionPage } from "@/content/slice";

export const metadata: Metadata = metadataFor("/session");

const row = offerRow("session");
const read = offerRow("read");
const check = offerRow("check");
const slice = offerRow("slice");
const copy = seoCopy["/session"];
const action = { href: "#intake", label: "Reserve my Session" };

/* Each line of "what is not" already names where that thing lives. */
const elsewhere = [
  { href: check.href, label: check.name },
  { href: slice.href, label: slice.name },
  { href: "/pricing", label: "Every published price" },
];

const start = copy.faq?.[2];
const next = "A next step, if you want one";
const routes: readonly RouteItem[] = [
  {
    id: "idea",
    label: "An idea, no code",
    title: "Start here.",
    body: start?.answer ?? row.body,
    tone: "mint",
    here: action,
  },
  {
    id: "code",
    label: "Code that is stuck",
    title: `That is ${check.name}.`,
    body: `${check.body} ${check.credit}`,
    tone: "mist",
    next: { label: next, name: check.name, price: check.price, meter: check.meter, href: check.href },
  },
  {
    id: "unsure",
    label: "Not sure yet",
    title: `Try ${read.name} first.`,
    body: `${read.body} ${read.credit}`,
    tone: "blue",
    next: { label: next, name: read.name, price: read.price, meter: read.meter, href: read.href },
  },
];

export default function SessionPage() {
  return (
    <Page>
      <BreadcrumbJsonLd
        items={[
          { name: "Pricing", url: canonicalUrl("/pricing") },
          { name: "Technical consultation", url: canonicalUrl("/session") },
        ]}
      />
      <ServiceJsonLd
        name={offer.session.name}
        description={offer.session.description}
        price={offer.session.price}
        path="/session"
        serviceType="Technical consultation and software scoping"
      />
      {copy.faq ? <FAQPageJsonLd items={copy.faq} /> : null}
      <NoScriptLayout />

      <EngageHero
        name={row.name}
        backHref="/pricing"
        tone="mint"
        title={
          <>
            Ninety minutes. <em>A written scope.</em>
          </>
        }
        line={sessionPage.dek}
        price={row.price}
        meter={row.meter}
        action={action}
      >
        <SessionStrip />
        <Credit>{row.credit}</Credit>
      </EngageHero>

      <Block
        id="leave-with"
        ground="mist"
        title={
          <>
            What you <em>leave with.</em>
          </>
        }
        line={sessionPage.not}
      >
        <Deliverable figure={<ScopeSheet />} items={sessionPage.in} />
      </Block>

      <Block id="not" title="What it is not" line="Each of these has its own page and its own price.">
        <Fit
          cards={sessionPage.out.map((text, index) => ({
            ...asCard(text),
            ...elsewhere[index],
            kind: "no" as const,
            tone: index === 0 ? ("coral" as const) : undefined,
          }))}
        />
      </Block>

      <Block id="fit" title="Is the Session your start?" line="Pick where you are. Each answer has a published price.">
        <Routes label="Where you are" items={routes} />
      </Block>

      <Split id="questions" title="Before you book">
        <Questions items={(copy.faq ?? []).map((item) => ({ q: item.question, a: item.answer }))} />
      </Split>

      <FormBand
        title={
          <>
            Reserve <em>your ninety minutes.</em>
          </>
        }
        line="Write what is stuck. A person replies within one business day."
        aside={<Pills items={[row.meter, row.credit]} />}
      >
        <BriefIntake type="start" source="session" />
      </FormBand>
      <StickyBar href={action.href} label="Reserve" note={row.name} />
    </Page>
  );
}
