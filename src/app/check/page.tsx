import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd, FAQPageJsonLd, ServiceJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { metadataFor } from "@/content/seo-copy";
import { PulseCheckIntake } from "@/components/intake/PulseCheckIntake";
import { Room } from "@/components/pulse/engage/parts";
import { offerRow } from "@/components/pulse/engage/offers";
import {
  Deliverable,
  EngageHero,
  Outcomes,
  StepsDiagram,
  Trio,
  type Outcome,
  type SampleDoc,
} from "@/components/pulse/pricing2/engagement";
import { NoScriptLayout, Questions, Split, cx } from "@/components/pulse/pricing2/parts";
import styles from "@/components/pulse/pricing2/p2.module.css";
import { checkDays, checkNext, checkOffer, checkQuestions } from "@/content/check";
import { signalLanes } from "@/content/signals";
import { buildKeepReport, buildRepairReport } from "@/content/check-reports";
import { caseNumber } from "@/content/lots";
import { offer } from "@/content/offer";
import { parseCheckCase } from "@/lib/check-case";

export const metadata: Metadata = metadataFor("/check");

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const row = offerRow("check");
const slice = offerRow("slice");
const close = offerRow("close");
const repair = buildRepairReport();
const keep = buildKeepReport();

const sample: SampleDoc = {
  kind: "Condition report",
  prepared: repair.prepared,
  verdictLabel: "Verdict",
  verdict: repair.verdict,
  source: repair.clientLine,
  sections: [
    { title: "The read", body: repair.read },
    { title: "What it takes", body: repair.takes },
  ],
  findings: repair.findings,
  limits: repair.limits,
  sourceNote: repair.sourceNote,
};

const rebuildAnswer = checkQuestions.find((item) => /rebuild/i.test(item.q));
const delivery = checkDays[checkDays.length - 1];

const outcomes: readonly Outcome[] = [
  {
    id: "keep",
    label: "Keep",
    title: "You do not need us.",
    body: `${keep.takes} ${keep.limits[keep.limits.length - 1] ?? ""}`,
    tone: "mint",
    note: "Nothing to buy.",
  },
  {
    id: "repair",
    label: "Repair",
    title: "A fixed quote for the repair.",
    body: `${delivery.body} ${checkOffer.credit}`,
    tone: "mist",
    next: {
      label: "A next step, if you want one",
      name: slice.name,
      price: slice.price,
      meter: slice.meter,
      href: slice.href,
    },
  },
  {
    id: "rebuild",
    label: "Rebuild",
    title: "A rebuild, priced in writing.",
    body: `${rebuildAnswer?.a ?? ""} ${checkOffer.credit}`,
    tone: "blue",
    next: {
      label: "A next step, if you want one",
      name: close.name,
      price: close.price,
      meter: close.meter,
      href: close.href,
    },
  },
];

/* Four questions at most. The rebuild question is answered in the verdicts above. */
const questions = checkQuestions.filter((item) => !/rebuild|Lahore/i.test(item.q)).slice(0, 4);

export default async function CheckPage({ searchParams }: Readonly<PageProps>) {
  /* A visitor sent here from a match arrives with what they told us in the address. */
  const view = parseCheckCase(await searchParams);
  const personal = view.kind === "personal";

  return (
    <div className={cx("bp-page", styles.page)}>
      <BreadcrumbJsonLd
        items={[
          { name: "Pricing", url: canonicalUrl("/pricing") },
          { name: "Code audit", url: canonicalUrl("/check") },
        ]}
      />
      <ServiceJsonLd
        name={offer.check.name}
        description={offer.check.description}
        price={offer.check.price}
        path="/check"
        serviceType="Code audit"
      />
      {/* Only the questions shown on the page are marked up. */}
      <FAQPageJsonLd items={questions.map((item) => ({ question: item.q, answer: item.a }))} />
      <NoScriptLayout />
      <EngageHero
        name={row.name}
        backHref="/pricing"
        title={
          <>
            A written <em>verdict.</em>
          </>
        }
        line={row.body}
        price={row.price}
        meter={row.meter}
        credit={checkOffer.credit}
        action={{ href: "#start", label: "Reserve my Check" }}
      >
        <Trio labels={["Keep", "Repair", "Rebuild"]} />
      </EngageHero>

      <Deliverable
        id="p2-deliverable"
        title="The report is yours."
        line="A sample, so you can see the shape before you pay."
        doc={sample}
      />

      <StepsDiagram
        id="p2-steps"
        title="From booking to verdict."
        line="Reserve without paying. Then five days, one written answer."
        before={checkNext.steps.slice(0, 3)}
        days={checkDays}
        finish="Verdict"
      />

      {/* The published rubric: what the audit looks for, before anyone pays. */}
      <Split
        id="p2-look-for"
        title="What the five days look for"
        line="Twenty-one conditions we recognise, in four lanes. This is the vocabulary, not a diagnosis: a verdict needs the repository."
      >
        <div className={styles.lanes}>
          {signalLanes.map((lane) => (
            <section key={lane.category}>
              <h3 className={styles.laneTitle}>{lane.category}</h3>
              <ol className={styles.findings}>
                {lane.signals.map((signal, index) => (
                  <li key={signal.id}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {signal.says}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </Split>

      <Outcomes
        id="p2-next"
        title="Then what happens?"
        line="Three possible verdicts. Pick one to see what follows."
        items={outcomes}
        start={1}
      />

      <Split id="p2-questions" title="The uncomfortable questions">
        <Questions items={questions} />
      </Split>

      {/* The booking form: the target of every "Reserve my Check" link (#start). */}
      <div className="bpe">
        <Room
          title="Reserve a slot. No payment yet."
          dek={checkNext.pay}
          aside={
            personal ? (
              <>
                <h3 className="bpe-room-k">Where we would start, from what you told us</h3>
                <ol>
                  {view.lines.map((item, index) => (
                    <li key={item.id}>
                      <span>{index + 1}</span>
                      {item.look}
                    </li>
                  ))}
                </ol>
                {view.closest ? (
                  <p>
                    Closest study on file:{" "}
                    <Link href={`/work/${view.closest.lot.slug}`}>
                      {caseNumber(view.closest.lot)} · {view.closest.lot.client}
                    </Link>
                  </p>
                ) : null}
              </>
            ) : undefined
          }
        >
          <PulseCheckIntake source="check" />
        </Room>
      </div>
    </div>
  );
}
