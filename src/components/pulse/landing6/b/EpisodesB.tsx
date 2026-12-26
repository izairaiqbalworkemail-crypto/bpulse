import type { ReactNode } from "react";
import { Portrait } from "@/components/pulse/Portrait";
import { specialists } from "@/content/specialists";
import { FAQPageJsonLd } from "@/lib/JsonLd";
import { Reveal } from "../Reveal";
import { Section } from "../Shell";
import { Build } from "./Build";
import { Closing } from "./Closing";
import { buildData, closingData, peopleData, pricesData } from "./data";
import { MobileBar } from "./MobileBar";
import { People } from "./People";
import { Prices } from "./Prices";

/** Episodes 6 to 9: the people, what we build, prices, questions and the free review. */
export function EpisodesB({ now }: { now: Date }) {
  const portraits: Record<string, ReactNode> = Object.fromEntries(
    specialists.map((person) => [person.id, <Portrait key={person.id} person={person} sizes="(max-width: 699px) 92vw, 420px" />]),
  );
  const closing = closingData();

  return (
    <>
      <Section
        id="people"
        tone="mint"
        layout="stepped"
        wipe="right"
        bones={[
          [3, 4, "01 · what do you need"],
          [9, 2, "02 · portraits"],
          [3, 2, "03 · person"],
          [3, 2, "04 · person"],
          [3, 2, "05 · person"],
        ]}
        index="06"
        eyebrow="The people"
        title="Meet the people who build it."
        lede="Named engineers with public profiles. Choose what you need and see whose discipline fits, and what to bring them."
      >
        <Reveal>
          <People data={peopleData()} portraits={portraits} />
        </Reveal>
      </Section>

      <Section
        id="build"
        tone="white"
        layout="giant"
        wipe="left"
        bones={[
          [3, 3, "01 · disciplines"],
          [9, 3, "02 · technologies"],
          [12, 1, "03 · example and first step"],
        ]}
        index="07"
        eyebrow="What we build"
        title={["AI, web, mobile", "and cloud."]}
        lede="Five disciplines and the technologies behind each. Choose one to see an example and the engagement it starts with."
      >
        <Reveal>
          <Build data={buildData(now)} />
        </Reveal>
      </Section>

      <Section
        id="prices"
        tone="blue"
        layout="giant"
        wipe="diag"
        bones={[
          [2, 2, "01"],
          [2, 2, "02"],
          [2, 2, "03"],
          [2, 2, "04"],
          [2, 2, "05"],
          [2, 2, "06"],
        ]}
        index="08"
        eyebrow="Prices in the open"
        title={["Every price,", "published."]}
        lede="Six engagements, from a free written review to ongoing support. The same price for every client."
      >
        <Reveal>
          <Prices data={pricesData(now)} />
        </Reveal>
      </Section>

      <Section
        id="review"
        tone="cloud"
        layout="poster"
        photo={{ src: "/projects/editorial/care.webp", position: "50% 55%" }}
        wipe="right"
        bones={[
          [6, 3, "01 · four questions"],
          [6, 3, "02 · free review form"],
        ]}
        index="09"
        eyebrow="Questions and your next step"
        title="Questions, then a free review."
        lede="Four answers buyers ask for first. Then send a short brief and get a written reply."
      >
        <FAQPageJsonLd items={closing.faq} />
        <Reveal>
          <Closing data={closing} />
        </Reveal>
      </Section>

      <MobileBar
        label={closing.primary.label}
        href={closing.primary.href}
        note={`${closing.review.price}. A written reply in ${closing.review.meter.toLowerCase()}.`}
        until="review"
      />
    </>
  );
}
