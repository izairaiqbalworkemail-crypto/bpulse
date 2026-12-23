import "@/app/pulse-engage.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { ServiceJsonLd } from "@/lib/JsonLd";
import { Desk } from "@/components/conversation/Desk";
import { InView } from "@/components/pulse/InView";
import { HandFigure } from "@/components/pulse/engage/figures";
import {
  Arrow,
  Head,
  Named,
  OfferTop,
  Price,
  Questions,
  Room,
  Run,
} from "@/components/pulse/engage/parts";
import { afterCopy } from "@/content/home";
import { ladder, ladderPrices, money, noDiscount } from "@/content/ladder";
import { pageFrame } from "@/content/platform";
import {
  auditPrice,
  secondChair,
  secondChairAudit,
  secondChairCompare,
  secondChairMonth,
  secondChairQuestions,
  secondChairSkills,
  secondChairTiers,
} from "@/content/second-chair";
import { getSpecialist } from "@/content/specialists";
import { admission, assignmentHistory, signalsClosed } from "@/lib/assignment";

export const metadata: Metadata = buildMetadata({
  title: "Second Chair",
  description: pageFrame.secondChair,
  path: "/second-chair",
});

const row = ladder.find((item) => item.href === "/second-chair")!;

export default function SecondChairPage() {
  const person = getSpecialist(secondChair.assignedId);
  const first = person.name.split(" ")[0] ?? person.name;
  const line = admission(person);
  const history = assignmentHistory(person);
  const fixed = signalsClosed(person);
  const ours = secondChairCompare.columns.length - 1;

  return (
    <div className="bp-page bpe">
      <ServiceJsonLd
        name={secondChair.name}
        description={pageFrame.secondChair}
        price={ladderPrices.standingMin}
      />

      <OfferTop
        name={secondChair.name}
        tone="mist"
        title={secondChair.problem[0]}
        lede={
          <>
            {secondChair.problem[1]} {secondChair.problem[2]}
          </>
        }
        price={row.price}
        meter={row.meter}
        credit={afterCopy.cancel}
        facts={["A named engineer", "Your repository"]}
      >
        <Link href="#start" className="bp-btn bp-btn-pulse">
          Write to {first}
          <Arrow />
        </Link>
        <Link href="#tiers" className="bp-link">
          The published tiers
        </Link>
      </OfferTop>

      <section className="bpe-sec bpe-tight" aria-labelledby="promise-heading">
        <div className="bp-shell">
          <div className="bpe-sc-promise">
            <div>
              <h2 id="promise-heading" className="bpe-h2">
                {secondChair.promise[0]} <em>{secondChair.promise[1]}</em>
              </h2>
              <p className="bp-lede">{secondChair.problemDek}</p>
            </div>
            <figure className="bpe-sc-hand">
              <HandFigure />
              <figcaption className="bpe-sc-hand-cap">
                <span>We stop.</span>
                <span>Your team carries on.</span>
              </figcaption>
            </figure>
          </div>
          <ul className="bpe-sc-what">
            {secondChair.promiseWhat.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="bp-under-cloud">
        <section id="tiers" className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="tiers-heading">
          <div className="bp-shell">
            <Head id="tiers-heading" title="The published prices" lede={noDiscount} />
            <ul className="bpe-tiers">
              {secondChairTiers.map((tier, index) => (
                <InView as="li" key={tier.id} className="bpe-tier" delay={index * 50}>
                  <h3 className="bpe-tier-name">{tier.name}</h3>
                  <p className="bpe-tier-price">{tier.price}</p>
                  <p className="bpe-tier-meter">{tier.meter}</p>
                  <p className="bpe-tier-body">{tier.body}</p>
                </InView>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="bpe-sec bpe-white bpe-flush" aria-labelledby="skills-heading">
        <div className="bp-shell">
          <Head id="skills-heading" title="What gets taught: four things, on your code" />
          <Run steps={secondChairSkills.map((skill) => ({ title: skill.name, body: skill.body }))} />
        </div>
      </section>

      <div className="bp-under-white">
        <section id="teacher" className="bpe-sec bp-sheet bp-sheet-mist" aria-labelledby="teacher-heading">
          <div className="bp-shell">
            <h2 id="teacher-heading" className="bp-sr">
              Who teaches: {person.name}
            </h2>
            <Named
              person={person}
              label={`Who teaches · you would work with ${first}`}
              note={
                <>
                  <b>{secondChair.teachLine}</b>
                  <p>
                    {line.standing}. {line.dateNote}
                  </p>
                </>
              }
            >
              {history.length > 0 ? (
                <div>
                  <h3 className="bpe-hw-k">Assigned before</h3>
                  <ul>
                    {history.map((item) => (
                      <li key={item.lot.slug}>
                        <Link href={`/work/${item.lot.slug}`}>{item.lot.client}</Link>
                        <span>
                          {" "}
                          · {item.capability}
                          {item.lead ? ". Lead." : "."}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div>
                <h3 className="bpe-hw-k">More</h3>
                <ul>
                  {fixed.length > 0 ? <li>Conditions already fixed · {fixed.length}</li> : null}
                  <li>
                    <Link href="/standard">The standard</Link>
                  </li>
                  <li>
                    <Link href={`/team/${person.id}`}>Professional profile</Link>
                  </li>
                </ul>
              </div>
            </Named>
          </div>
        </section>
      </div>

      <div className="bp-under-mist">
        <section id="month" className="bpe-sec bp-sheet bp-sheet-white" aria-labelledby="month-heading">
          <div className="bp-shell">
            <Head
              id="month-heading"
              title="A month on your repository, not a syllabus"
              lede="A syllabus means the content was written before they started."
            />
            <Run
              steps={secondChairMonth.map((week) => {
                const [n, title] = week.label.split(" · ");
                return { n, title: title ?? week.label, body: week.detail };
              })}
            />
          </div>
        </section>
      </div>

      <section id="audit" className="bpe-sec bpe-white bpe-flush" aria-labelledby="audit-heading">
        <div className="bp-shell bpe-sc-audit">
          <div className="bpe-sc-audit-say">
            <p className="bp-label">The Capability Audit</p>
            <h2 id="audit-heading" className="bpe-h2">
              {secondChairAudit.claim}
            </h2>
            <p className="bpe-sc-audit-fig">
              <Price value={money(auditPrice)} />
              <span>{secondChairAudit.buyable}</span>
            </p>
          </div>
          <ul className="bpe-sc-audit-looks" aria-label="What it looks at">
            {secondChairAudit.looks.map((look) => (
              <li key={look.name}>
                <b>{look.name}</b>
                <span>{look.body}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="against" className="bpe-sec bpe-white bpe-flush" aria-labelledby="against-heading">
        <div className="bp-shell">
          <Head id="against-heading" title="Your codebase, or a course" />
          <div className="bpe-tablewrap" tabIndex={0} role="region" aria-labelledby="against-heading">
            <table className="bpe-table bpe-against">
              <thead>
                <tr>
                  <td />
                  {secondChairCompare.columns.map((column, index) => (
                    <th key={column} scope="col" className={index === ours ? "is-ours" : undefined}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {secondChairCompare.rows.map((item) => (
                  <tr key={item.label}>
                    <th scope="row">{item.label}</th>
                    {item.cells.map((cell, index) => (
                      <td
                        key={`${item.label}-${secondChairCompare.columns[index]}`}
                        className={index === ours ? "is-ours" : undefined}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="bpe-table-hint">Swipe the table sideways to see every column.</p>
          <p className="bpe-callout">{secondChair.concede}</p>
        </div>
      </section>

      <section id="questions" className="bpe-sec bpe-white bpe-flush" aria-labelledby="questions-heading">
        <div className="bp-shell">
          <Head id="questions-heading" title="The questions, including the one you are already asking" />
          <Questions items={secondChairQuestions} />
        </div>
      </section>

      <Room under="white" title="Published. Cancel any month." dek={`Write ${first}. He reads it.`}>
        <Desk scriptId="second-chair" ending="enquiry" />
      </Room>
    </div>
  );
}
