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
  const people = peopleData();
  const build = buildData(now);
  const prices = pricesData(now);

  return (
    <>
      <Section
        id="people"
        tone="mint"
        layout="stepped"
        wipe="right"
        bones={[
          [3, 4],
          [9, 2, "portraits"],
          [3, 2],
          [3, 2],
          [3, 2],
        ]}
        title={people.head.title}
        lede={people.head.lede}
      >
        <Reveal>
          <People data={people} portraits={portraits} />
        </Reveal>
      </Section>

      <Section
        id="build"
        tone="white"
        layout="giant"
        wipe="left"
        bones={[
          [3, 3, "disciplines"],
          [9, 3, "technologies"],
          [12, 1],
        ]}
        title={build.head.title}
        lede={build.head.lede}
      >
        <Reveal>
          <Build data={build} />
        </Reveal>
      </Section>

      <Section
        id="prices"
        tone="blue"
        layout="giant"
        wipe="diag"
        bones={[
          [2, 2],
          [2, 2],
          [2, 2],
          [2, 2],
          [2, 2],
          [2, 2],
        ]}
        title={prices.head.title}
        lede={prices.head.lede}
      >
        <Reveal>
          <Prices data={prices} />
        </Reveal>
      </Section>

      <Section
        id="review"
        tone="cloud"
        layout="poster"
        photo={{ src: "/projects/editorial/care.webp", position: "50% 55%" }}
        wipe="right"
        bones={[
          [6, 3, "questions"],
          [6, 3, "the form"],
        ]}
        title={closing.head.title}
        lede={closing.head.lede}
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
