"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Closing } from "../landing2/Closing";
import { Graph } from "../landing2/Graph";
import { journeyFor } from "../landing2/journeys";
import shared from "../landing2/landing.module.css";
import { chooseNeed, discoveryFrom, setReference, type StartEnquiry } from "../useHomePath";
import { Hero } from "./Hero";
import { StickyAction } from "./StickyAction";
import v from "./v3.module.css";

function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener("studio-path", notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener("studio-path", notify);
  };
}

/* Everything that waits for a reveal is shown at once when scripts are off. */
const withoutScripts = `[data-rv],[data-rv] *{opacity:1!important;transform:none!important}`;

/**
 * The page frame. It owns only what needs the browser: the journey in the
 * address, the capabilities graph and the enquiry form. Every other section
 * is rendered on the server and arrives as a slot.
 */
export function Landing3({
  initialSearch,
  kicker,
  review,
  offerLine,
  stage,
  facts,
  proof,
  people,
  steps,
  prices,
}: {
  /** The query string the server rendered with, so the journey needs no script. */
  initialSearch: string;
  kicker: string;
  review: string;
  offerLine: string | null;
  stage: ReactNode;
  facts: ReactNode;
  proof: ReactNode;
  people: ReactNode;
  steps: ReactNode;
  prices: ReactNode;
}) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => initialSearch,
  );
  const { goal, plan, origin } = discoveryFrom(search);

  const start: StartEnquiry = (ref) => {
    if (ref) setReference(ref);
    const section = document.getElementById("start");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  };

  return (
    <div className={`${shared.page} ${v.page}`}>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <Hero
        journey={journeyFor(goal.id)}
        onChoose={chooseNeed}
        kicker={kicker}
        review={review}
        offerLine={offerLine}
        stage={stage}
        facts={facts}
      />
      {proof}
      {people}
      <div className={v.tight}>
        <Graph need={plan.need.id} onNeed={chooseNeed} onStart={start} />
      </div>
      {steps}
      {prices}
      <div className={v.tight}>
        <Closing
          goal={goal.id}
          need={plan.need.id}
          origin={origin}
          prompt={plan.prompt}
          placeholder={plan.placeholder}
        />
      </div>
      <StickyAction note="Free review. Reply in one business day." />
    </div>
  );
}
