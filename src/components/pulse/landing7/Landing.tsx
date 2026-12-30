import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";
import { ToolRail } from "../cleanup/ToolRail";
import { ReceiptPress } from "../cleanup/ReceiptPress";
import { ServiceLockup } from "../cleanup/ServiceMark";
import { cleanupPackages, cleanupPrice } from "@/content/cleanup";
import { Explorer } from "@/components/pulse/Explorer";
import { Portrait } from "@/components/pulse/Portrait";
import { ProjectIllustration } from "@/components/pulse/work/ProjectIllustration";
import { buildData } from "../landing6/b/data";
import { plans } from "../landing6/data";
import {
  call,
  email,
  everyone,
  shelf,
  founder,
  founderWords,
  prices,
  scope,
  lookFirst,
  readers,
} from "./data";
import { LahoreLine } from "./Illustrations";
import { MobileBar } from "./MobileBar";
import { ReadForm } from "./ReadForm";
import { StartingPoints } from "./StartingPoints";
import { Review } from "./Review";
import { Seen } from "./Seen";
import { Start, type StartPlan } from "./Start";
import { TechMap } from "./TechMap";
import { Products } from "./Products";
import { StudyRail } from "./StudyRail";
import post from "./layers/post.webp";
import s from "./landing.module.css";

const at = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className={s.more} href={href}>
      {children}
      <span aria-hidden="true">↗</span>
    </Link>
  );
}

function Hero() {
  return (
    <section className={s.hero} id="top" data-l7-hero>
      <div className={`${s.wrap} ${s.heroText}`}>
        <h1>
          <span className={s.quiet}>Product engineering studio in Lahore. AI, web and mobile.</span>
          <span className={s.headline}>
            <span>Show us your product.</span>{" "}
            <span>
              An engineer{" "}
              <em>
                writes back.
                <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 11C52 3 96 15 150 9s98-7 147 1" pathLength={1} />
                </svg>
              </em>
            </span>
          </span>
        </h1>
        <p className={s.heroLede}>
          A free written review of your site or your idea, within one business day.
        </p>
        <div className={s.heroForm}>
          <ReadForm id="hero" tone="blue" promise="No call, no pitch. One reply, then we stop.">
            <span className={s.readers}>
              {readers.map((person) => (
                <Portrait key={person.id} person={person} sizes="32px" className={s.reader} />
              ))}
              <span>Read by a senior engineer.</span>
            </span>
          </ReadForm>
        </div>
      </div>
      <div className={s.heroStage}>
        <div className={s.heroPanel}>
          <p className={s.heroNote}>
            An example, using a read we have published. <Link href="/read">See a full read</Link>
          </p>
          <Review notes={lookFirst} />
        </div>
      </div>
    </section>
  );
}

function Cleanup() {
  return (
    <Seen as="section" labelledBy="l7-cleanup" className={s.rescue} loop>
      <div className={s.printRoom}>
        <div className={s.wrap + " " + s.cleanup}>
          <div className={s.statement}>
            <Link href="/vibe-code-cleanup" className={s.service}>
              <ServiceLockup onDark />
            </Link>
            <h2 id="l7-cleanup">
              Keep the app.
              <br />
              Lose the{" "}
              <span>
                bugs.
                <svg viewBox="0 0 260 40" fill="none" aria-hidden="true">
                  <path
                    d="M4 31Q98 1 254 10Q141 13 61 35"
                    pathLength={1}
                    stroke="#ff805e"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
            <p>
              Built with AI? We remove duplicate code, repair security gaps and test the fixes before you
              ship.
            </p>
            <div className={s.cleanupActions}>
              <Link className={s.button} href="/vibe-code-cleanup#launch-check">
                Rescue my app <span aria-hidden="true">↗</span>
              </Link>
              <More href="/vibe-code-cleanup#audit">See the $2 fix</More>
            </div>
            <p className={s.proof}>
              This sample shop charged the right amount but invoiced $2 extra. Press the orange key to
              compare receipts.
            </p>
          </div>
          <ReceiptPress />
        </div>
      </div>
      <div className={s.wrap + " " + s.tools}>
        <ToolRail />
      </div>
    </Seen>
  );
}

function HowWeWork() {
  return (
    <Seen as="section" className={s.band + " " + s.process} labelledBy="l7-how">
      <div className={s.wrap + " " + s.how}>
        <div>
          <h2 id="l7-how">
            Your project,
            <br />
            <span>in writing.</span>
          </h2>
          <p className={s.lede}>
            Before the first line of code, we agree on the scope, the price and what you’ll be able to
            use.
          </p>
          <ol className={s.steps}>
            <li>Approve the work and price in writing.</li>
            <li>Review changes and their cost before we start them.</li>
            <li>Take over the code, accounts and runbook with training from your engineers.</li>
          </ol>
          <More href="/demo/handover">Open a sample handover</More>
        </div>
        <Seen className={s.sheet}>
          <div className={s.sheetHead}>
            <span>Sample scope of work</span>
            <span>{scope.meter}</span>
          </div>
          <h3>{scope.name}</h3>
          <p>{scope.dek}</p>
          <h4>Included</h4>
          <ul>
            {scope.included.map((text, i) => (
              <li key={text}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m2 10 5 5L18 4" pathLength={1} style={at(460 + i * 150)} />
                </svg>
                {text}
              </li>
            ))}
          </ul>
          <details>
            <summary>What’s outside this scope</summary>
            <ul>
              {scope.excluded.map((text) => (
                <li key={text}>
                  <span aria-hidden="true">–</span>
                  {text}
                </li>
              ))}
            </ul>
          </details>
          <div className={s.sheetFoot}>
            <b>{scope.price}</b>
            <More href="/first-slice">Full scope</More>
          </div>
        </Seen>
      </div>
    </Seen>
  );
}

function WhatWeBuild({ now }: { now: Date }) {
  return (
    <section className={s.band + " " + s.mist} aria-labelledby="l7-build">
      <div className={s.wrap}>
        <Seen as="header" className={s.head}>
          <h2 id="l7-build">Under the hood.</h2>
          <p className={s.lede}>
            Pick a discipline to see the tools, an engineering example and a starting price.
          </p>
        </Seen>
        <TechMap data={buildData(now)} />
      </div>
    </section>
  );
}

function Work() {
  return (
    <section className={s.band + " " + s.studies} aria-labelledby="l7-work">
      <div className={s.wrap}>
        <Seen as="header" className={s.head}>
          <h2 id="l7-work">Engineering studies.</h2>
          <p className={s.lede}>
            See how we’d solve a specific problem, from verifying an identity to moving medical records.
          </p>
        </Seen>
        <StudyRail>
          {shelf.map((item, index) => (
            <Seen key={item.id} as="li" className={s.study}>
              <Link href={`/work/${item.id}`} style={at((index % 3) * 85)}>
                <span className={s.cover}>
                  <ProjectIllustration project={item} />
                </span>
                <span className={s.industry}>{item.industry}</span>
                <h3>
                  {item.name} <span aria-hidden="true">↗</span>
                </h3>
                <p>{item.scope}</p>
                <span className={s.chips}>
                  {item.technologies.slice(0, 3).map((tech) => (
                    <span key={tech}>
                      <BrandMark size={20} name={tech} />
                      {tech}
                    </span>
                  ))}
                </span>
              </Link>
            </Seen>
          ))}
        </StudyRail>
        <More href="/work">See all the work</More>
      </div>
    </section>
  );
}

function Needs() {
  return (
    <Seen as="section" className={s.band + " " + s.needs} labelledBy="l7-needs">
      <div className={s.wrap}>
        <header className={s.head}>
          <h2 id="l7-needs">Who fits your project?</h2>
          <More href="/match">Find a match</More>
        </header>
        <Explorer />
      </div>
    </Seen>
  );
}

function People() {
  return (
    <section className={s.band + " " + s.people} aria-labelledby="l7-people">
      <div className={s.wrap}>
        <Seen className={s.peopleGrid}>
          <div>
            <h2 id="l7-people">
              Your team in
              <br />
              <span>Lahore.</span>
            </h2>
            <p className={s.lede}>Based in Pakistan, working with teams in the US and Europe.</p>
            <More href="/team">All {everyone.length} profiles</More>
          </div>
          <figure className={s.founder}>
            <blockquote>“{founderWords}”</blockquote>
            <figcaption>
              <Portrait person={founder} sizes="52px" className={s.sign} />
              <span>
                <b>{founder.name}</b>
                {founder.role}
              </span>
            </figcaption>
          </figure>
        </Seen>
        <Seen>
          <ul className={s.crew}>
            {everyone
              .filter((person) => person.id !== founder.id)
              .map((person, i) => (
                <li key={person.id} style={at((i % 3) * 65 + Math.floor(i / 3) * 80)}>
                  <Link href={`/team/${person.id}`} className={s.member}>
                    <Portrait person={person} sizes="64px" className={s.face} />
                    <span>
                      <b>{person.name}</b>
                      {person.role}
                    </span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                </li>
              ))}
          </ul>
        </Seen>
      </div>
      <Seen className={s.skyline}>
        <LahoreLine />
      </Seen>
    </section>
  );
}
function Prices({ now }: { now: Date }) {
  const data = prices(now);
  /* "per month" moves beside the duration so the amount stays short */
  const monthly = / per month$/;
  const starts: StartPlan[] = plans(now).map(({ id, label, engagement, href, meter, price, was }) => ({
    id,
    label,
    engagement,
    href,
    meter: monthly.test(price) ? `${meter}, per month` : meter,
    price: price.replace(monthly, ""),
    was: was ? was.replace(monthly, "") : null,
  }));
  starts.push({
    id: "ai-built",
    label: "AI-built app",
    engagement: cleanupPackages.review.name,
    meter: "Written response",
    price: cleanupPrice("review"),
    was: null,
    href: "/vibe-code-cleanup#packages",
  });
  return (
    <Seen as="section" className={s.band + " " + s.blue} labelledBy="l7-prices">
      <div className={s.wrap + " " + s.prices}>
        <div>
          <h2 id="l7-prices">What will it cost?</h2>
          <p className={s.lede}>
            Choose the closest project type for a suggested first step, its price and how long it takes.
          </p>
          <Start plans={starts} />
        </div>
        <Seen className={s.list}>
          <ul>
            {data.rows.map((row, i) => (
              <li key={row.id} style={at(80 * i)}>
                <Link href={row.href}>
                  <span>
                    <b>{row.name}</b>
                    {row.meter}
                  </span>
                  <span className={s.price}>
                    {row.was && (
                      <s>
                        <span className={s.sr}>Published price </span>
                        {row.was}
                      </s>
                    )}
                    <b>{row.price}</b>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {data.offer && <p className={s.offer}>{data.offer}</p>}
          <More href="/pricing">See prices and what’s included</More>
        </Seen>
      </div>
    </Seen>
  );
}

function Close() {
  return (
    <Seen as="section" id="free-read" className={s.band + " " + s.ink} labelledBy="l7-close">
      <div className={s.wrap + " " + s.close}>
        <div className={s.closeText}>
          <h2 id="l7-close">
            What’s next for <span>your product?</span>
          </h2>
          <p className={s.lede}>
            Send us your idea or a link. A senior engineer will email you what they’d check first and
            why.
          </p>
          <ReadForm id="close" tone="ink" promise="Free. One written reply within one business day." />
          <p className={s.alt}>
            <a
              href={call.href}
              {...(call.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              Book a call
            </a>
            <a href={`mailto:${email}`}>{email}</a>
          </p>
        </div>
        <div className={s.mail} aria-hidden="true">
          <svg viewBox="0 0 540 378" fill="none">
            <path
              stroke="#929eed"
              strokeDasharray="2 7"
              d="M-20 341C176 342 168 49 392 40S533 181 427 145C342 103 500 14 591 26"
            />
            <path
              stroke="#ff775a"
              strokeWidth="3"
              pathLength={1}
              d="M-20 341C176 342 168 49 392 40S533 181 427 145C342 103 500 14 591 26"
            />
          </svg>
          <Image src={post} alt="" sizes="(min-width: 980px) 540px, 230px" />
        </div>
      </div>
    </Seen>
  );
}

export function Landing({ now }: { now: Date }) {
  return (
    <div className={s.page}>
      <Hero />
      <StartingPoints now={now} />
      <Cleanup />
      <Products />
      <Work />
      <WhatWeBuild now={now} />
      <HowWeWork />
      <Needs />
      <People />
      <Prices now={now} />
      <Close />
      <MobileBar />
    </div>
  );
}
