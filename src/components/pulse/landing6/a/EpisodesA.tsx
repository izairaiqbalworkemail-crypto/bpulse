import { Deliverables } from "./Deliverables";
import { HowItWorks } from "./HowItWorks";
import { Situation } from "./Situation";
import { Work } from "./Work";

/** Episodes 2 to 5: the situation, what you get, how it works, selected work. */
export function EpisodesA({ now }: { now: Date }) {
  return (
    <>
      <Situation />
      <Deliverables now={now} />
      <HowItWorks now={now} />
      <Work />
    </>
  );
}
