import "@/app/pulse-caps.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { getProject } from "@/content/projects";
import { ProjectCover } from "@/components/pulse/Poster";
import { allMissionsWithPrice } from "@/content/missions";

import { InView } from "@/components/pulse/InView";
import { Portrait } from "@/components/pulse/Portrait";
import {
  MissionLedger,
  type LedgerMission,
} from "@/components/pulse/caps/MissionLedger";
import { Explorer } from "@/components/pulse/Explorer";
import { CapsClose } from "@/components/pulse/caps/shared";
import {
  GlyphAccept,
  GlyphBoundary,
  GlyphDeliver,
} from "@/components/pulse/caps/emblems";

export const metadata: Metadata = buildMetadata({
  title: "Capabilities",
  description:
    "Connect your product goals to the skills, projects and engineering services that fit them.",
  path: "/missions",
});

const shape = [
  {
    title: "Deliverables",
    body: "Agree on the code, documentation and walkthrough your team will receive.",
    glyph: <GlyphDeliver />,
  },
  {
    title: "Boundaries",
    body: "See which requests are included and which would change the estimate.",
    glyph: <GlyphBoundary />,
  },
  {
    title: "Acceptance",
    body: "Decide how to test the result before the first change is made.",
    glyph: <GlyphAccept />,
  },
];

const solutions: Record<string, [string, string, string]> = {
  "ship-the-last-twenty": [
    "We’re stuck before launch.",
    "Build a repeatable release process and test how to roll back a change.",
    "sully",
  ],
  "hold-production": [
    "The same failures keep coming back.",
    "Find the failure, set up alerts and give your team a recovery guide.",
    "fullscript",
  ],
  "model-in-the-product": [
    "Our AI demo needs real users.",
    "Connect the model to a product screen and plan what happens if it fails.",
    "myusta",
  ],
  "prove-the-model": [
    "We can’t tell when the AI is wrong.",
    "Test real examples and agree on the answers that need a human review.",
    "wearmeout",
  ],
  "compliance-grade": [
    "We need to pass a security review.",
    "Document access rules, test permissions and make data changes reversible.",
    "deepidv",
  ],
  "keep-the-capability": [
    "Only one person knows the system.",
    "Pair on real changes and leave the team with a guide they can use independently.",
    "breakthrough-pulse",
  ],
};

export default function MissionsPage() {
  const missions = allMissionsWithPrice();

  const ledger: LedgerMission[] = missions.map((mission) => {
    const [problem, solution, example] = solutions[mission.slug];
    const project = getProject(example);
    const href = "/missions/" + mission.slug;
    return {
      slug: mission.slug,
      category: mission.category,
      card: (
        <>
          <div className="bpc-solution">
            <p className="bp-label">{mission.category}</p>
            <h3 className="bpc-card-title">
              <Link href={href}>{problem}</Link>
            </h3>
            <p className="bpc-card-name">{solution}</p>
          </div>
          <div className="bpc-connections">
            <div className="bpc-people-links">
              {mission.people.map((person) => (
                <Link key={person.id} href={"/team/" + person.id}>
                  <Portrait person={person} sizes="28px" />
                  {person.name.split(" ")[0]}
                </Link>
              ))}
            </div>
            <Link className="bpc-example" href={"/work/" + project.id}>
              <span>
                <ProjectCover project={project} />
              </span>
              Related work · {project.name} ↗
            </Link>
          </div>
          <Link className="bpc-card-foot" href={href}>
            <span>
              <strong>{mission.ladder.price}</strong>
              {mission.ladder.name}
            </span>
            <span>
              View scope <span aria-hidden>→</span>
            </span>
          </Link>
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
            Choose a goal to see relevant skills and project examples. Open a
            profile for individual credits or a project for the technical
            details.
          </p>
        </div>
      </header>

      <section className="bp-shell bpc-discover" aria-label="The five needs">
        <Explorer />
      </section>

      <div className="bp-under-cloud">
        <section
          className="bp-sheet bp-sheet-white bpc-catalogue"
          aria-labelledby="catalogue"
        >
          <div className="bp-shell">
            <div className="bp-head-row">
              <InView as="header" className="bp-head">
                <p className="bp-label">Project planning</p>
                <h2 id="catalogue" className="bp-display">
                  What’s holding you back?
                </h2>
                <p className="bp-lede">
                  Find the problem closest to yours. Open a scope to see what’s
                  included and how to test the result.
                </p>
              </InView>
              <Link href="/pricing" className="bp-link">
                Compare prices
              </Link>
            </div>

            <MissionLedger missions={ledger} />

            <ul className="bpc-shape" aria-label="What every engagement names">
              {shape.map((block, i) => (
                <InView
                  as="li"
                  key={block.title}
                  className="bpc-shape-item"
                  delay={i * 80}
                >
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
                How pricing works
              </h2>
              <p>
                Use the prices above to compare starting options. We confirm the
                scope and fee in writing after reviewing your project.
              </p>
            </aside>
          </div>
        </section>
      </div>

      <CapsClose line="Tell us where you’re stuck. Get a free written recommendation." />
    </div>
  );
}
