"use client";

import { useSyncExternalStore } from "react";
import { chooseNeed, discoveryFrom, setReference, type StartEnquiry } from "../useHomePath";
import { Closing } from "./Closing";
import { Graph } from "./Graph";
import { Hero } from "./Hero";
import { journeyFor } from "./journeys";
import { People } from "./People";
import { Pricing, type OfferView } from "./Pricing";
import { Process } from "./Process";
import { Proof } from "./Proof";
import s from "./landing.module.css";

function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener("studio-path", notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener("studio-path", notify);
  };
}

/* Everything that waits for a reveal is shown at once when scripts are off. */
const withoutScripts = `
[data-rv],[data-cap],[data-stairs] li,[data-stairs] [data-settle]{opacity:1!important;transform:none!important}
[data-curtain]{display:none!important}
[data-art] img{transform:none!important}
`;

export function Landing({
  initialSearch,
  offer,
  offerLine,
}: {
  /** The query string the server rendered with, so the journey needs no script. */
  initialSearch: string;
  offer: OfferView;
  offerLine: string | null;
}) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => initialSearch,
  );
  const { goal, plan, origin } = discoveryFrom(search);
  const journey = journeyFor(goal.id);

  const start: StartEnquiry = (ref) => {
    if (ref) setReference(ref);
    const section = document.getElementById("start");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  };

  return (
    <div className={s.page}>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <Hero journey={journey} onChoose={chooseNeed} offerLine={offerLine} />
      <Proof />
      <Graph need={plan.need.id} onNeed={chooseNeed} onStart={start} />
      <Process />
      <Pricing offer={offer} />
      <People />
      <Closing
        goal={goal.id}
        need={plan.need.id}
        origin={origin}
        prompt={plan.prompt}
        placeholder={plan.placeholder}
      />
    </div>
  );
}
