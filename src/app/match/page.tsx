import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor } from "@/content/seo-copy";
import { Trail } from "@/components/Trail";
import { MatchDesk } from "@/components/match/MatchDesk";
import { getCatalogue } from "@/content/catalogue";
import { pageFrame } from "@/content/platform";
import { signalTaxonomy, signalCategoryLabel } from "@/content/signals";
import { offer } from "@/content/offer";
import { money } from "@/content/ladder";
import s from "@/components/tools/studio.module.css";

const caseCount = getCatalogue().length;
const checkPrice = money(offer.check.price);

export const metadata: Metadata = metadataFor("/match");

const PASSES = [
  {
    number: "01",
    title: "Read your words",
    body: "The stuck part, heard as conditions. Word-bounded matching against published conditions, not a guessed parse. Nothing typed about yourself.",
  },
  {
    number: "02",
    title: `Checked our work`,
    body: `${caseCount} catalog entries. Your brief is compared with public engineering examples and internal products.`,
  },
  {
    number: "03",
    title: "Ranked who could take it",
    body: "Relevant profiles, ordered by technical focus, domain and stack. The studio confirms availability separately.",
  },
  {
    number: "04",
    title: "Shaped it",
    body: "A range you can put a name on, read from the distinct conditions. Fewer than two conditions, a person takes it, and the page says so.",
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
    <div className={`bp-page ${s.tool}`}>
      <header className={`bp-shell ${s.head}`}>
        <Trail items={[{ name: "Match" }]} path="/match" />
        <p className={s.eyebrow}>Free tool</p>
        <h1 className={s.title}>
          Describe what <em>is stuck.</em>
        </h1>
        <p className={s.lede}>{pageFrame.match}</p>
      </header>

      <section className={`bp-shell ${s.matchDesk}`} aria-label="The match">
        <MatchDesk />
      </section>

      <section className={`bp-shell ${s.section}`} aria-labelledby="passes-heading">
        <h2 id="passes-heading" className={s.h2}>
          What happens to your words: four passes, each one shown
        </h2>
        <ol className={s.steps}>
          {PASSES.map((step) => (
            <li key={step.number} className={s.step}>
              <span className={s.stepN}>{step.number}</span>
              <span>
                <span className={s.stepTitle}>{step.title}</span>
                <span className={s.stepBody}>{step.body}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className={s.note}>
          <Link href="/vibe-code-cleanup#launch-check">
            Built with AI? Try the Cleanup assessment →
          </Link>
        </p>
      </section>

      <section className={`bp-shell ${s.section}`} aria-labelledby="hear-heading">
        <h2 id="hear-heading" className={s.h2}>
          What we hear: {signalTaxonomy.length} conditions, four lanes
        </h2>
        <div className={s.lanes}>
          {[...groups.entries()].map(([category, list]) => (
            <div key={category} className={s.lane}>
              <div className={s.laneHead}>
                <span>
                  {signalCategoryLabel[category as keyof typeof signalCategoryLabel]}
                </span>
                <span className={s.laneCount}>{list.length}</span>
              </div>
              <ul className={s.laneList}>
                {list.map((item) => (
                  <li key={item.id}>{item.says}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="bp-shell" aria-labelledby="enough-heading">
        <div className={s.ctaPanel}>
          <div className={s.cta}>
            <div>
              <p className={s.eyebrow}>If the Read is not enough</p>
              <h2 id="enough-heading" className={s.ctaTitle}>
                The Check. {checkPrice}
              </h2>
              <p className={s.ctaDek}>
                A verdict of keep, repair, or rebuild. Written within {offer.check.duration}.
                Credited in full against a build in 30 days.
              </p>
            </div>
            <div className={s.ctaActions}>
              <Link href="/check#intake" className={s.primary}>
                Reserve my Check <span aria-hidden="true">→</span>
              </Link>
              <Link href="/read" className={s.quiet}>
                Get my free read
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
