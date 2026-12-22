import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { ServiceJsonLd } from "@/lib/JsonLd";
import { PulseCheckIntake } from "@/components/intake/PulseCheckIntake";
import { InView } from "@/components/pulse/InView";
import { CheckReports } from "@/components/pulse/engage/CheckReports";
import { VerdictFigure } from "@/components/pulse/engage/figures";
import {
  Arrow,
  Head,
  Named,
  OfferTop,
  Questions,
  Room,
  Run,
  Sits,
} from "@/components/pulse/engage/parts";
import {
  checkDays,
  checkGenericStarts,
  checkNext,
  checkNoHandoff,
  checkOffer,
  checkQuestions,
  checkRunner,
} from "@/content/check";
import { ladder } from "@/content/ladder";
import { caseNumber } from "@/content/lots";
import { offer } from "@/content/offer";
import { pageFrame } from "@/content/platform";
import { getSignal } from "@/content/signals";
import { getSpecialist } from "@/content/specialists";
import { admission, assignmentHistory, signalsClosed } from "@/lib/assignment";
import { parseCheckCase } from "@/lib/check-case";

export const metadata: Metadata = buildMetadata({
  title: "The Check",
  description: pageFrame.check,
  path: "/check",
});

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const row = ladder.find((item) => item.id === "check")!;

export default async function CheckPage({ searchParams }: Readonly<PageProps>) {
  const params = await searchParams;
  const view = parseCheckCase(params);
  const personal = view.kind === "personal";

  const person = getSpecialist(checkRunner.id);
  const line = admission(person);
  const led = assignmentHistory(person).filter((item) => item.lead);
  const fixed = signalsClosed(person);

  return (
    <div className="bp-page bpe">
      <ServiceJsonLd
        name={offer.check.name}
        description={offer.check.description}
        price={offer.check.price}
      />

      <OfferTop
        name={row.name}
        tone="ink"
        title={
          <>
            A written <em>verdict.</em>
          </>
        }
        lede={pageFrame.check}
        price={row.price}
        meter={row.meter}
        credit={checkOffer.credit}
        facts={checkOffer.facts}
      >
        <Link href="#start" className="bp-btn bp-btn-pulse">
          Reserve my Check
          <Arrow />
        </Link>
        <Link href="#deliverable" className="bp-link">
          See a real report
        </Link>
      </OfferTop>

      <section id="sits" className="bpe-sec bpe-tight" aria-labelledby="sits-heading">
        <div className="bp-shell bpe-ck-verdict">
          <div className="bpe-ck-verdict-fig">
            <VerdictFigure labels={["Keep", "Repair", "Rebuild"]} />
          </div>
          <div className="bpe-ck-verdict-say">
            <h2 className="bpe-h2">{checkOffer.verdict}</h2>
            <h3 id="sits-heading" className="bpe-h3">
              Where this sits
            </h3>
            <Sits here="check" only={["session", "check", "slice"]} rule={false} />
          </div>
        </div>
      </section>

      <div className="bp-under-cloud">
        <section
          id="deliverable"
          className="bpe-sec bp-sheet bp-sheet-mist"
          aria-labelledby="deliverable-heading"
        >
          <div className="bp-shell">
            <Head
              id="deliverable-heading"
              title="A real report, in full"
              lede="Not a preview. One where we repaired it, and one where we said you don't need us."
            />
            <CheckReports />
          </div>
        </section>
      </div>

      <div className="bp-under-mist">
        <section id="days" className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="days-heading">
          <div className="bp-shell">
            <Head
              id="days-heading"
              title="The five days"
              lede="Day 1 you receive nothing. That is the line that makes the rest believable."
            />
            <Run steps={checkDays.map((day) => ({ n: day.day, title: day.title, body: day.body }))} />
          </div>
        </section>
      </div>

      <section id="runner" className="bpe-sec bpe-white bpe-flush" aria-labelledby="runner-heading">
        <div className="bp-shell">
          <h2 id="runner-heading" className="bp-sr">
            Who runs it: {person.name}
          </h2>
          <Named
            person={person}
            label="Who runs it"
            note={
              <>
                <b>{checkNoHandoff}</b>
                <p>
                  {line.review} {line.dateNote}
                </p>
              </>
            }
          >
            <div>
              <h3 className="bpe-hw-k">Products led · {person.years}</h3>
              <ul>
                {led.map((item) => (
                  <li key={item.lot.slug}>
                    <Link href={`/work/${item.lot.slug}`}>{item.lot.client}</Link>
                    {item.status ? <span> · {item.status}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="bpe-hw-k">What they fixed</h3>
              <ul>
                {fixed.map((id) => (
                  <li key={id}>{getSignal(id).says}</li>
                ))}
              </ul>
            </div>
          </Named>
        </div>
      </section>

      <div className="bp-under-white">
        <section id="case" className="bpe-sec bp-sheet bpe-cloud" aria-labelledby="case-heading">
          <div className="bp-shell">
            <Head
              id="case-heading"
              title={personal ? "Based on what you told us, we'd start here" : "Where every Check starts"}
              lede={
                personal
                  ? "Your words, quoted. The closest published case, if two of what we found match."
                  : "Nothing was passed in. These four are generic. The same opening on every Check."
              }
            />
            <ol className="bpe-ck-case">
              {personal
                ? view.lines.map((item, index) => (
                    <InView as="li" key={item.id} delay={index * 50}>
                      <span className="bpe-run-n">{index + 1}</span>
                      <span className="bpe-ck-case-look">{item.look}</span>
                      {item.said ? (
                        <span className="bpe-ck-case-why">you said: “{item.said}”</span>
                      ) : null}
                    </InView>
                  ))
                : checkGenericStarts.map((item, index) => (
                    <InView as="li" key={item.look} delay={index * 50}>
                      <span className="bpe-run-n">{index + 1}</span>
                      <span className="bpe-ck-case-look">{item.look}</span>
                      <span className="bpe-ck-case-why">Generic. {item.why}</span>
                    </InView>
                  ))}
            </ol>
            {view.closest ? (
              <div className="bpe-ck-closest">
                <p className="bp-label">Closest engagement we&apos;ve run</p>
                <p className="bpe-ck-closest-t">
                  {caseNumber(view.closest.lot)} · {view.closest.lot.client}.{" "}
                  {view.closest.shared} of {view.closest.selected} things we have seen.
                </p>
                <p className="bp-lede">{view.closest.lot.summary}</p>
                <Link href={`/work/${view.closest.lot.slug}`} className="bp-link">
                  See the work
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <section id="questions" className="bpe-sec bpe-flush" aria-labelledby="questions-heading">
        <div className="bp-shell">
          <Head id="questions-heading" title="The questions, including the uncomfortable ones" />
          <Questions items={checkQuestions} />
        </div>
      </section>

      <Room
        title="Reserve a slot. No payment yet."
        dek="The money path first. Then the brief."
        aside={
          <>
            <h3 className="bpe-room-k">{checkNext.heading}</h3>
            <ol>
              {checkNext.steps.map((step, index) => (
                <li key={step}>
                  <span>{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <p>{checkNext.pay}</p>
          </>
        }
      >
        <PulseCheckIntake source="check" />
      </Room>
    </div>
  );
}
