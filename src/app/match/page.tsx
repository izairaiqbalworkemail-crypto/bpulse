import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { MatchDesk } from "@/components/match/MatchDesk";
import { InView } from "@/components/pulse/InView";
import { Arrow, Head, Price, Run } from "@/components/pulse/engage/parts";
import { getCatalogue } from "@/content/catalogue";
import { pageFrame } from "@/content/platform";
import { signalTaxonomy, signalCategoryLabel } from "@/content/signals";
import { offer } from "@/content/offer";
import { money } from "@/content/ladder";

const caseCount = getCatalogue().length;
const checkPrice = money(offer.check.price);

export const metadata: Metadata = buildMetadata({
  title: "Describe what is stuck.",
  description: pageFrame.match,
  path: "/match",
});

const PASSES = [
  {
    number: "01",
    label: "Read your words",
    title: "The stuck part, heard as conditions",
    body: "Word-bounded matching against published conditions. Not a guessed parse. Nothing typed about yourself.",
  },
  {
    number: "02",
    label: "Checked our work",
    title: `${caseCount} engagements, tagged from their own text`,
    body: "Every case is tagged from how it came in. Your words sit next to a case we already took, or they do not, and the page shows you the row.",
  },
  {
    number: "03",
    label: "Ranked who could take it",
    title: "What we found first, then what they have shipped",
    body: "What we found, then capability, domain, stack, and availability. The reason is the evidence, not a score.",
  },
  {
    number: "04",
    label: "Shaped it",
    title: "A range you can put a name on",
    body: "Read from the distinct conditions. Fewer than two conditions, a person takes it, and the page says so.",
  },
] as const;

export default function MatchPage() {
  const groups = new Map<string, (typeof signalTaxonomy)[number][]>();
  for (const item of signalTaxonomy) {
    const list = groups.get(item.category) ?? [];
    list.push(item);
    groups.set(item.category, list);
  }

  return (
    <div className="bp-page bpe">
      <section className="bpe-mt-top" aria-labelledby="match-heading">
        <div className="bp-shell bpe-mt-grid">
          <div className="bpe-mt-say">
            <h1 id="match-heading" className="bp-page-title bpe-top-title">
              Describe what <em>is stuck.</em>
            </h1>
            <p className="bp-lede">{pageFrame.match}</p>
            <div className="bpe-mt-side">
              <p>
                <b>
                  Other firms match on skills people typed about themselves. We assign from work
                  already shipped.
                </b>
              </p>
              <p>
                What came in broken, what the fix shipped. Your words run against the same language,
                and the page shows the rows that line up.
              </p>
            </div>
          </div>
          <div id="desk" className="bpe-mt-form bpe-desk">
            <MatchDesk />
          </div>
        </div>
      </section>

      <div className="bp-under-cloud">
        <section className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="passes-heading">
          <div className="bp-shell">
            <Head id="passes-heading" title="What happens to your words: four passes, each one shown" />
            <Run steps={PASSES.map((step) => ({ title: step.label, body: `${step.title}. ${step.body}` }))} />
          </div>
        </section>
      </div>

      <div className="bp-under-white">
        <section className="bpe-sec bp-sheet bp-sheet-mist" aria-labelledby="hear-heading">
          <div className="bp-shell">
            <Head id="hear-heading" title={`What we hear: ${signalTaxonomy.length} conditions, four lanes`} />
            <div className="bpe-mt-lanes">
              {[...groups.entries()].map(([category, list], index) => (
                <InView key={category} className="bpe-mt-lane" delay={index * 70}>
                  <h3 className="bpe-mt-lane-head">
                    <span>{signalCategoryLabel[category as keyof typeof signalCategoryLabel]}</span>
                    <span className="bp-chip bp-chip-mist">{list.length}</span>
                  </h3>
                  <ul>
                    {list.map((item) => (
                      <li key={item.id}>{item.says}</li>
                    ))}
                  </ul>
                </InView>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="bp-under-mist">
        <section className="bpe-cta bp-sheet bp-sheet-ink" aria-labelledby="enough-heading">
          <div className="bp-shell bpe-cta-grid">
            <div>
              <p id="enough-heading" className="bp-label">
                If the Read is not enough
              </p>
              <p className="bpe-room-title">
                The Check. <Price value={checkPrice} />
              </p>
              <p className="bpe-room-dek">
                A verdict of keep, repair, or rebuild. Written within {offer.check.duration}.
                Credited in full against a build in 30 days.
              </p>
            </div>
            <div className="bpe-actions">
              <Link href="/check#intake" className="bp-btn bp-btn-pulse">
                Reserve my Check
                <Arrow />
              </Link>
              <Link href="/read" className="bp-btn bp-btn-quiet">
                Get my free read
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
