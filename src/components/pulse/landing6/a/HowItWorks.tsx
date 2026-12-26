import { Reveal } from "../Reveal";
import { Section } from "../Shell";
import { flow, flowHead, flowIncluded, flowLink } from "./data";
import { Flow } from "./Flow";
import { InView } from "./InView";

/** Episode 4. What happens after the first message: four steps, each with its owner, its ask and its price. */
export function HowItWorks({ now }: { now: Date }) {
  return (
    <Section
      id="how"
      tone="ink"
      layout="stepped"
      wipe="left"
      backdrop={{ src: "/projects/editorial/motors.webp", position: "60% 50%" }}
      bones={[
        [12, 1],
        [6, 3, "drawing"],
        [6, 3, "we do, you do, it costs"],
      ]}
      title={flowHead.title}
      lede={flowHead.lede}
    >
      <Reveal>
        <InView>
          <Flow steps={flow(now)} link={flowLink} included={flowIncluded} />
        </InView>
      </Reveal>
    </Section>
  );
}
