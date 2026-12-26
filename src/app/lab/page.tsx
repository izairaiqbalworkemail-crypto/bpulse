import "@/app/pulse-caps.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { Trail } from "@/components/Trail";
import { allMissionsWithPrice } from "@/content/missions";
import { pageFrame } from "@/content/platform";
import { InView } from "@/components/pulse/InView";
import { ProofLab, type LabMission } from "@/components/pulse/caps/ProofLab";
import { CapsClose } from "@/components/pulse/caps/shared";

export const metadata: Metadata = buildMetadata({
  title: "Proof lab",
  description:
    "The extractor that powers the Read, run in your browser against synthetic input. No client data, no simulated activity, nothing sent.",
  path: "/lab",
});

function projection(): LabMission[] {
  return allMissionsWithPrice().map((mission) => ({
    slug: mission.slug,
    name: mission.name,
    category: mission.category,
    price: mission.ladder.price,
  }));
}

const method = [
  {
    title: "It only says what it can quote",
    body: "Every condition it reports carries the phrase from your text that triggered it. If nothing matches, it says nothing matched.",
  },
  {
    title: "It will not name a case from one condition",
    body: "One condition matches almost everything. Two or more are required before it suggests a finished project.",
  },
  {
    title: "It does not diagnose",
    body: "It reports conditions and similar cases. What is wrong with your build is a finding, and a finding is paid work.",
  },
];

export default function LabPage() {
  return (
    <div className="bp-page bpc bpc-l">
      <header className="bp-shell bpc-top">
        <Trail items={[{ name: "Proof lab" }]} path="/lab" />
        <div className="bpc-top-main">
          <p className="bp-label">Proof lab</p>
          <h1 className="bp-page-title bpc-title">
            Watch it <em>read a build.</em>
          </h1>
        </div>
        <div className="bpc-top-side">
          <p>{pageFrame.lab}</p>
          <ul className="bp-chips" aria-label="About this demonstration">
            <li className="bp-chip bp-chip-mint">Sample · synthetic input</li>
            <li className="bp-chip">Runs in this browser</li>
            <li className="bp-chip">Nothing sent · nothing stored</li>
          </ul>
        </div>
      </header>

      <section className="bp-shell bpc-bench" aria-label="The demonstration">
        <ProofLab missions={projection()} />
      </section>

      <div className="bp-under-cloud">
        <section className="bp-sheet bp-sheet-white bpc-method" aria-labelledby="method">
          <div className="bp-shell">
            <InView as="header" className="bp-head">
              <p className="bp-label">What this demonstrates</p>
              <h2 id="method" className="bp-display">
                The method, not a mock-up.
              </h2>
              <p className="bp-lede">
                This is the same extraction that runs on the Read. It matches phrases against
                a taxonomy built from conditions we have actually seen in engagements. It does
                not use a model, and it does not guess.
              </p>
            </InView>

            <ul className="bpc-rules">
              {method.map((block, i) => (
                <InView as="li" key={block.title} className="bpc-rule" delay={i * 80}>
                  <h3>{block.title}</h3>
                  <p>{block.body}</p>
                </InView>
              ))}
            </ul>

            <div className="bpc-method-next">
              <Link href="/read" className="bp-btn bp-btn-ink">
                Run it on your real build
                <span className="bp-btn-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
              <p>
                The Read is free. A named engineer writes back in one business day, with what
                they would look at first and what they could not tell from your description.
              </p>
            </div>
          </div>
        </section>
      </div>

      <CapsClose line="Sample data proves the method. Only your build proves the finding." />
    </div>
  );
}
