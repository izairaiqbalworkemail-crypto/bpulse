import Link from "next/link";
import { ladder } from "@/content/ladder";
import { InView } from "./InView";

function offer(id: (typeof ladder)[number]["id"]) {
  return ladder.find((entry) => entry.id === id) ?? null;
}

const steps = [
  {
    title: "Tell us",
    body: "Describe what you are building, or what is stuck. A named engineer reads it and writes back within one business day.",
    holds: "A written read of your situation",
    offers: ["read"],
  },
  {
    title: "Agree the scope",
    body: "Ninety minutes on your actual problem, or five days inside your repository. You leave with the scope and the price in writing.",
    holds: "A written scope and a fixed price",
    offers: ["session", "check"],
  },
  {
    title: "Build in the open",
    body: "The people named on the scope do the work. You follow progress, findings and documents in your own client workspace.",
    holds: "Working software, in production",
    offers: ["slice", "close"],
  },
  {
    title: "Own it, or keep us on",
    body: "The repository, the notes and the release process are yours. If you want the same people to stay on after launch, they do.",
    holds: "The handover, and a team on call",
    offers: ["standing"],
  },
] as const;

/**
 * How an engagement runs, from the first message to the handover: four steps,
 * what you hold at the end of each, and the published offers that buy it.
 */
export function Path() {
  return (
    <div className="bp-under-white">
      <section id="process" className="bp-block bp-sheet bp-sheet-mist" aria-labelledby="bp-path-title">
        <div className="bp-shell">
          <InView className="bp-head-row">
            <div className="bp-head">
              <p className="bp-label">How engagements work</p>
              <h2 id="bp-path-title" className="bp-display">
                Four steps, and something in your hands after each.
              </h2>
            </div>
            <Link href="/pricing" className="bp-link">
              Every published price
            </Link>
          </InView>

          <ol className="bp-steps">
            {steps.map((step, i) => (
              <InView as="li" key={step.title} className="bp-step" delay={i * 70}>
                <span className="bp-step-n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="bp-step-title">{step.title}</h3>
                <p className="bp-step-body">{step.body}</p>
                <p className="bp-step-holds">
                  <span>You hold</span>
                  {step.holds}
                </p>
                <ul className="bp-step-offers">
                  {step.offers.map((id) => {
                    const item = offer(id);
                    if (!item) return null;
                    return (
                      <li key={id}>
                        <Link href={item.href}>
                          <span>{item.name}</span>
                          <span>{item.price}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </InView>
            ))}
          </ol>

          <p className="bp-sample">
            <span className="bp-chip bp-chip-mist">Sample</span>
            See the client workspace with an invented project in it.
            <Link href="/demo" className="bp-link">
              Open the sample workspace
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
