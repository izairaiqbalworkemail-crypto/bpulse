import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import { BreadcrumbJsonLd, FAQPageJsonLd, ServiceJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { Desk } from "@/components/conversation/Desk";
import { EngageHero } from "@/components/pulse/pricing2/engagement";
import { NoScriptLayout, Questions, Split } from "@/components/pulse/pricing2/parts";
import { Seats } from "@/components/pulse/engage2/art";
import { StickyBar } from "@/components/pulse/engage2/client";
import {
  Block,
  FormBand,
  Learn,
  Page,
  PersonChip,
  SideTier,
  Tickets,
  Versus,
} from "@/components/pulse/engage2/parts";
import s from "@/components/pulse/engage2/e2.module.css";
import { afterCopy } from "@/content/home";
import { ladder, noDiscount, standingRange } from "@/content/ladder";
import { pageFrame } from "@/content/platform";
import {
  secondChair,
  secondChairAudit,
  secondChairCompare,
  secondChairMonth,
  secondChairQuestions,
  secondChairSkills,
  secondChairTiers,
} from "@/content/second-chair";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { getSpecialist } from "@/content/specialists";

export const metadata: Metadata = metadataFor("/second-chair");

const row = ladder.find((item) => item.href === "/second-chair")!;
const copy = seoCopy["/second-chair"];

const monthly = secondChairTiers.filter((tier) => /per month$/.test(tier.price));
const handover = secondChairTiers.find((tier) => tier.id === "handover")!;
const audit = secondChairTiers.find((tier) => tier.id === "audit")!;

export default function SecondChairPage() {
  const person = getSpecialist(secondChair.assignedId);
  const first = person.name.split(" ")[0] ?? person.name;
  const action = { href: "#start", label: `Write to ${first}` };
  const [works, confirm] = secondChair.teachLine.split(". ");

  return (
    <Page>
      <BreadcrumbJsonLd
        items={[
          { name: "Pricing", url: canonicalUrl("/pricing") },
          { name: "Engineering support after launch", url: canonicalUrl("/second-chair") },
        ]}
      />
      {/* The published band, both ends, not the lowest price alone. */}
      <ServiceJsonLd
        name={secondChair.name}
        description={pageFrame.secondChair}
        price={standingRange}
        path="/second-chair"
        serviceType="Ongoing engineering support and knowledge transfer"
      />
      {copy.faq ? <FAQPageJsonLd items={copy.faq} /> : null}
      <NoScriptLayout />

      <EngageHero
        name={secondChair.name}
        backHref="/pricing"
        tone="blue"
        title={
          <>
            Support until <em>your team has it.</em>
          </>
        }
        line={`${works}. ${secondChair.promiseWhat[1]}`}
        price={row.price}
        meter={row.meter}
        credit={afterCopy.cancel}
        action={action}
      >
        <Seats />
      </EngageHero>

      <Block
        id="tiers"
        title={
          <>
            Published <em>monthly prices.</em>
          </>
        }
        line={secondChair.promiseWhat[3]}
      >
        <Tickets tiers={monthly} lead="second-chair" />
        <div className={s.sideTiers}>
          <SideTier tier={handover} tone="mint" />
          <SideTier
            id="audit"
            tier={audit}
            tone="mist"
            note={`${secondChairAudit.claim} ${secondChairAudit.buyable}`}
            chips={secondChairAudit.looks}
          />
        </div>
        <p className={s.rule}>{noDiscount}</p>
      </Block>

      <Block
        id="skills"
        ground="ink"
        title={
          <>
            Built so you <em>stop needing us.</em>
          </>
        }
        line={secondChair.promise.join(" ")}
      >
        <Learn
          skills={secondChairSkills}
          monthTitle="A month on your repository"
          weeks={secondChairMonth}
        />
      </Block>

      <Block
        id="against"
        title={
          <>
            Your codebase, <em>or a course.</em>
          </>
        }
        line="Pick an alternative to set it beside Second Chair."
      >
        <Versus columns={secondChairCompare.columns} rows={secondChairCompare.rows} />
        <p className={s.concede}>{secondChair.concede}</p>
      </Block>

      <Split id="questions" title="The questions you are already asking">
        <Questions items={secondChairQuestions} />
      </Split>

      <FormBand
        title={
          <>
            Published. <em>Cancel any month.</em>
          </>
        }
        line={`Write to ${first}. He reads it. ${confirm}`}
        aside={
          <div id="teacher">
            <PersonChip person={person} />
          </div>
        }
      >
        <Desk scriptId="second-chair" ending="enquiry" />
      </FormBand>
      <StickyBar href={action.href} label="Write" note={secondChair.name} />
    </Page>
  );
}
