import { Reveal } from "../Reveal";
import { Section } from "../Shell";
import { flow, flowIncluded, flowLink } from "./data";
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
        [12, 1, "01 · four steps"],
        [6, 3, "02 · drawing"],
        [6, 3, "03 · we do / you do / it costs"],
      ]}
      index="04"
      eyebrow="How it works"
      title="What happens after you write"
      lede="Four steps, in order. Each shows what we do, what you do and what it costs."
    >
      <Reveal>
        <InView>
          <Flow steps={flow(now)} link={flowLink} included={flowIncluded} />
        </InView>
      </Reveal>
    </Section>
  );
}
