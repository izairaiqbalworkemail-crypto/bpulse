import "@/app/pulse-caps.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { getLot } from "@/content/lots";
import { allMissionsWithPrice } from "@/content/missions";
import { pageFrame } from "@/content/platform";
import { InView } from "@/components/pulse/InView";
import { Portrait } from "@/components/pulse/Portrait";
import { MissionLedger, type LedgerMission } from "@/components/pulse/caps/MissionLedger";
import { Explorer } from "@/components/pulse/Explorer";
import { CapsClose } from "@/components/pulse/caps/shared";
import { GlyphAccept, GlyphBoundary, GlyphDeliver } from "@/components/pulse/caps/emblems";

export const metadata: Metadata = buildMetadata({
  title: "Capabilities",
  description:
    "Start from what you need, or from the business problem. Each capability names its people, the products where we have done it and a published price; each mission names its deliverables, its prerequisites, its boundaries and the evidence it rests on.",
  path: "/missions",
});

const shape = [
  {
    title: "Deliverables",
    body: "What lands in your repository. Named before we start, so it can be refused.",
    glyph: <GlyphDeliver />,
  },
  {
    title: "Boundaries",
    body: "What we will not do. A scope that cannot be refused cannot be estimated.",
    glyph: <GlyphBoundary />,
  },
  {
    title: "Acceptance",
    body: "How you will know it worked, written before the work rather than after.",
    glyph: <GlyphAccept />,
  },
];

export default function MissionsPage() {
  const missions = allMissionsWithPrice();

  const ledger: LedgerMission[] = missions.map((mission) => {
    const proof = mission.proof.map((slug) => getLot(slug).client);
    return {
      slug: mission.slug,
      category: mission.category,
      card: (
        <>
          <p className="bp-chip">{mission.category}</p>
          <h3 className="bpc-card-title">
            <Link href={`/missions/${mission.slug}`}>{mission.problem}</Link>
          </h3>
          <p className="bpc-card-name">{mission.name}</p>

          <div className="bpc-card-who">
            <span className="bp-faces">
              {mission.people.map((person) => (
                <Portrait key={person.id} person={person} sizes="30px" />
              ))}
            </span>
            <span>{mission.people.map((person) => person.name).join(", ")}</span>
          </div>
          <p className="bpc-card-proof">
            {proof.length > 0 ? `Shown on ${proof.join(" and ")}` : "No client case yet"}
          </p>

          <p className="bpc-card-foot">
            <span>
              <strong>{mission.ladder.price}</strong>
              {mission.ladder.name}
            </span>
            <span className="bpc-card-go" aria-hidden="true">
              →
            </span>
          </p>
        </>
      ),
    };
  });

  return (
    <div className="bp-page bpc">
      <header className="bp-shell bpc-top">
        <div className="bpc-top-main">
          <p className="bp-label">Capabilities</p>
          <h1 className="bp-page-title bpc-title">
            What you need, <em>and who does it.</em>
          </h1>
        </div>
        <div className="bpc-top-side">
          <p>
            We build new products, put AI into production, finish and extend existing
            software, untangle hard technical problems and keep products running. Choose a
            need, a person or a project and see what it is connected to.
          </p>
        </div>
      </header>

      <section className="bp-shell bpc-discover" aria-label="The five needs">
        <Explorer />
      </section>

      <div className="bp-under-cloud">
        <section className="bp-sheet bp-sheet-white bpc-catalogue" aria-labelledby="catalogue">
          <div className="bp-shell">
            <div className="bp-head-row">
              <InView as="header" className="bp-head">
                <p className="bp-label">Engagements in detail</p>
                <h2 id="catalogue" className="bp-display">
                  Or start from the problem.
                </h2>
                <p className="bp-lede">{pageFrame.missions}</p>
              </InView>
              <Link href="/pricing" className="bp-link">
                Every published price
              </Link>
            </div>

            <MissionLedger missions={ledger} />

            <ul className="bpc-shape" aria-label="What every engagement names">
              {shape.map((block, i) => (
                <InView as="li" key={block.title} className="bpc-shape-item" delay={i * 80}>
                  {block.glyph}
                  <div>
                    <h3>{block.title}</h3>
                    <p>{block.body}</p>
                  </div>
                </InView>
              ))}
            </ul>

            <aside className="bpc-quote" aria-labelledby="not-a-quote">
              <h2 id="not-a-quote" className="bpc-quote-title">
                A published price is not a quote.
              </h2>
              <p>
                The price on a mission is the published price of the offer that buys it. The
                number for your matter is written before any code, and only after a Check has
                read the repository. No mission here is a binding quotation.
              </p>
            </aside>
          </div>
        </section>
      </div>

      <CapsClose line="Not sure which mission? The Read names it for free." />
    </div>
  );
}
