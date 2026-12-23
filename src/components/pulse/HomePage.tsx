"use client";

import { Hero } from "./Hero";
import { Work } from "./Work";
import { People } from "./People";
import { Capabilities } from "./Capabilities";
import { Engagement } from "./Engagement";
import { Path } from "./Path";
import { Enquiry } from "./Enquiry";
import {
  chooseNeed,
  useHomePath,
  setReference,
  type StartEnquiry,
} from "./useHomePath";

export function HomePage() {
  const { goal, plan, origin } = useHomePath();
  const start: StartEnquiry = (ref) => {
    if (ref) setReference(ref);
    const section = document.getElementById("start");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  };
  return (
    <div className="bp-home">
      <Hero path={goal} />
      <Capabilities
        initialNeed={plan.need.id}
        onSelect={chooseNeed}
        onStart={start}
      />
      <Work key={"work-" + goal.id} path={goal} onStart={start} />
      <Path key={"demo-" + plan.need.id} path={plan} onStart={start} />
      <People key={"team-" + plan.need.id} path={plan} onStart={start} />
      <Engagement onStart={start} />
      <Enquiry path={plan} goal={goal} origin={origin} />
    </div>
  );
}
