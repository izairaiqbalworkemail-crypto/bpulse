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
import { activeOffer } from "@/content/launch-offer";
import { buildData } from "../landing6/b/data";
import { plans } from "../landing6/data";
import {
  call,
  closePromise,
  email,
  everyone,
  shelf,
  statusOf,
  founder,
  founderWords,
  lookFirst,
  notMarketplace,
  prices,
  readers,
  scope,
  situations,
} from "./data";
import {
  DemoAndInbox,
  LahoreLine,
  LetterSent,
  NapkinSketch,
  Pen,
  PriceTag,
  StuckBar,
} from "./Illustrations";
import { MobileBar } from "./MobileBar";
import { ReadForm } from "./ReadForm";
import { Review } from "./Review";
import { Seen } from "./Seen";
import { Start, type StartPlan } from "./Start";
import { TechMap } from "./TechMap";
import { Products } from "./Products";
import s from "./landing.module.css";

const at = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={s.more}>
      <span>{children}</span>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M4 10h12M11 5l5 5-5 5" />
      </svg>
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
        <p className={s.heroLede}>A free written review of your site or your idea, within one business day.</p>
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
    <Seen as="section" labelledBy="l7-cleanup" className={s.rescue}>
      <div className={s.printRoom}>
        <div className={s.wrap + " " + s.cleanup}>
          <div className={s.statement}>
            <Link href="/vibe-code-cleanup" className={s.service}>
              <ServiceLockup onDark />
            </Link>
            <h2 id="l7-cleanup">
              Keep the app.
              <br />
              <em>
                Lose the{" "}
                <span>
                  bugs.
                  <svg viewBox="0 0 260 40" aria-hidden="true">
                    <path
                      d="M4 31Q98 1 254 10Q141 13 61 35"
                      fill="none"
                      stroke="#ff805e"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </em>
            </h2>
            <p>
              Built it with AI? We keep what works, remove duplicate code and fix security and
              performance issues.
            </p>
            <div className={s.cleanupActions}>
              <Link className={s.rescueButton} href="/vibe-code-cleanup#launch-check">
                Rescue my app <span aria-hidden="true">↗</span>
              </Link>
              <More href="/vibe-code-cleanup#audit">See the $2 fix</More>
            </div>
            <p className={s.proof}>
              <b>Sample shop.</b> The printer shows the original $2 balance, then the fixed receipt.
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

function Situation() {
  const rows = [
    {
      art: <NapkinSketch />,
      said: "I have an idea and nobody technical.",
      answer: `${situations.slice.body} It takes ${situations.slice.meter}.`,
      href: "/first-slice",
      link: "See what a first slice includes",
    },
    {
      art: <StuckBar />,
      said: "The build has been at ninety percent for months.",
      answer:
        "We spend five business days inside your repository and give you a written verdict: keep, repair or rebuild, with what each would take.",
      href: "/check",
      link: "See a real check report",
    },
    {
      art: <DemoAndInbox />,
      said: "The AI demo was great. Then real users showed up.",
      answer:
        "We build the evaluation, and the fallback for when the model is wrong, so the feature holds up on real data.",
      href: "/missions/ai",
      link: "How we put a model into a product",
    },
  ];
  return (
    <section className={`${s.band} ${s.white}`} aria-labelledby="l7-situation">
      <div className={s.wrap}>
        <Seen as="header" className={s.head}>
          <h2 id="l7-situation" data-a="rise">
            Most projects do not fail on the code.
          </h2>
        </Seen>
        <ul className={s.situations}>
          {rows.map((row) => (
            <Seen as="li" key={row.href} className={s.situation}>
              <div className={s.sitArt}>{row.art}</div>
              <p className={s.said} data-a="rise" style={at(80)}>
                “{row.said}”
              </p>
              <div className={s.answer} data-a="rise" style={at(200)}>
                <p>{row.answer}</p>
                <More href={row.href}>{row.link}</More>
              </div>
            </Seen>
          ))}
        </ul>
      </div>
    </section>
  );
}

function HowWeWork() {
  const parts = [
    { note: "Written before we start.", title: "In scope", items: scope.included, kind: "in" },
    { note: "What is left out, said out loud.", title: "Not in scope", items: scope.excluded, kind: "out" },
    { note: "The price does not move.", title: "Price", items: [scope.price], kind: "price" },
  ] as const;
  return (
    <section className={`${s.band} ${s.cloud}`} aria-labelledby="l7-how">
      <Seen className={`${s.wrap} ${s.how}`}>
        <div className={s.howText}>
          <h2 id="l7-how" data-a="rise">
            Nothing moves on a handshake.
          </h2>
          <p className={s.lede} data-a="rise" style={at(100)}>
            The scope is agreed in writing before any code. Every change is priced and re-signed before we do
            it.
          </p>
          <p className={s.aside} data-a="rise" style={at(200)}>
            At the end: runbook, credentials transfer, training. Then we revoke what we held.{" "}
            <b>No hostage codebases.</b>
          </p>
        </div>

        <div className={s.sheetGrid}>
          <div className={s.paper} data-a="settle" aria-hidden="true" />
          <header className={s.sheetHead} data-a="rise" style={at(250)}>
            <p>
              <span>Scope of work</span>
              <span>{scope.meter}</span>
            </p>
            <h3>{scope.name}</h3>
            <p>{scope.dek}</p>
          </header>
          {parts.map((part, index) => (
            <div key={part.title} className={s.sheetRow} data-kind={part.kind}>
              <p className={s.note} style={at(900 + index * 520)}>
                <span data-a="write" style={at(900 + index * 520)}>
                  {part.note}
                </span>
                <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d={index % 2 ? "M0 14C28 26 62 2 100 12" : "M0 10C30 -2 66 24 100 12"}
                    pathLength={1}
                    data-a="draw"
                    style={at(1150 + index * 520)}
                  />
                </svg>
                {index === parts.length - 1 ? (
                  <i className={s.pen} data-a="pen" aria-hidden="true">
                    <Pen />
                  </i>
                ) : null}
              </p>
              <div className={s.sheetPart} data-a="rise" style={at(380 + index * 130)}>
                <h4>{part.title}</h4>
                <ul>
                  {part.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
          <footer className={s.sheetFoot} data-a="rise" style={at(800)}>
            <span>Signed, client</span>
            <span>Signed, studio</span>
          </footer>
        </div>
      </Seen>
    </section>
  );
}

function WhatWeBuild({ now }: { now: Date }) {
  return (
    <section className={`${s.band} ${s.mist}`} aria-labelledby="l7-build">
      <div className={s.wrap}>
        <Seen as="header" className={`${s.head} ${s.headSplit}`}>
          <h2 id="l7-build" data-a="rise">
            Bring the idea. We will help you build it.
          </h2>
          <p className={s.lede} data-a="rise" style={at(120)}>
            You do not need to know what a vector index is. You need to know what your customer should be
            able to do.
          </p>
        </Seen>
        <Seen>
          <div data-a="rise" style={at(160)}>
            <TechMap data={buildData(now)} />
          </div>
        </Seen>
      </div>
    </section>
  );
}

function Needs({ now }: { now: Date }) {
  const offer = prices(now).offer;
  return (
    <section className={`${s.band} ${s.white} ${s.needs}`} aria-labelledby="l7-needs">
      <div className={s.wrap}>
        <Seen as="header" className={s.head}>
          <h2 id="l7-needs" data-a="rise">
            Tell us what you need. See who picks it up.
          </h2>
        </Seen>
        <Explorer />
        {offer ? (
          <Seen className={s.needsOffer}>
            <p data-a="rise">{offer}</p>
            <More href="/pricing">See every price</More>
          </Seen>
        ) : null}
      </div>
    </section>
  );
}

function Work() {
  return (
    <section className={`${s.band} ${s.cloud}`} aria-labelledby="l7-work">
      <div className={s.wrap}>
        <Seen as="header" className={`${s.head} ${s.headRow}`}>
          <h2 id="l7-work" data-a="rise">
            Work you can read before you write to us.
          </h2>
          <div data-a="rise" style={at(120)}>
            <More href="/work">See all the work</More>
          </div>
        </Seen>
        <Seen>
          <ul className={s.shelf}>
            {shelf.slice(0, 6).map((item, index) => (
              <li key={item.id} data-a="rise" style={at((index % 3) * 90 + Math.floor(index / 3) * 160)}>
                <Link href={`/work/${item.id}`} className={s.card}>
                  <span className={s.cover}>
                    <ProjectIllustration project={item} />
                  </span>
                  <span className={s.cardStatus}>
                    {statusOf(item)} · {item.industry}
                  </span>
                  <b>{item.name}</b>
                  <span className={s.cardLine}>{item.scope}</span>
                  <span className={s.chips}>
                    {item.technologies.slice(0, 3).map((tech) => (
                      <i key={tech}>
                        <BrandMark name={tech} size={22} />
                        {tech}
                      </i>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Seen>
      </div>
    </section>
  );
}

function People() {
  return (
    <section className={`${s.band} ${s.cloud} ${s.people}`} aria-labelledby="l7-people">
      <div className={s.wrap}>
        <Seen className={s.peopleGrid}>
          <div className={s.founderHead}>
            <h2 id="l7-people" data-a="rise">
              You will know who is building it.
            </h2>
            <p className={s.lede} data-a="rise" style={at(100)}>
              {notMarketplace} The people who scope the work are the people who ship it.
            </p>
          </div>
          <figure className={s.founder} data-a="rise" style={at(180)}>
            <blockquote>
              <p>{founderWords}</p>
            </blockquote>
            <figcaption>
              <Portrait person={founder} sizes="64px" className={s.sign} />
              <span>
                <b>{founder.name}</b>
                {founder.role}
              </span>
            </figcaption>
          </figure>
        </Seen>
        <Seen>
          <ul className={s.crew}>
            {everyone.map(({ person, first }, index) => (
              <li key={person.id} data-a="rise" style={at((index % 6) * 70 + Math.floor(index / 6) * 140)}>
                <Link href={`/team/${person.id}`} className={s.member}>
                  <Portrait person={person} sizes="(min-width: 1040px) 190px, 45vw" className={s.face} />
                  <b>{person.name}</b>
                  <span className={s.role}>{person.role}</span>
                  <span className={s.memberLink}>See what {first} has built</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className={s.crewMore}>
            <More href="/team">Meet all {everyone.length} people</More>
          </p>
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
  const offer = activeOffer(now);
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
    <section className={`${s.band} ${s.blue}`} aria-labelledby="l7-prices">
      <Seen className={`${s.wrap} ${s.startWrap}`}>
        <div data-a="rise">
          <Start plans={starts} />
        </div>
      </Seen>
      <Seen className={`${s.wrap} ${s.prices}`}>
        <div className={s.pricesText}>
          <h2 id="l7-prices" data-a="rise">
            These are the prices.
          </h2>
          <p className={s.lede} data-a="rise" style={at(100)}>
            {data.line}
          </p>
          <div className={s.tag}>
            <PriceTag label={offer ? `−${offer.percent}%` : "$"} />
          </div>
        </div>
        <div className={s.list}>
          <ul>
            {data.rows.map((row, index) => (
              <li key={row.id} data-a="rise" style={at(180 + index * 110)}>
                <div>
                  <h3>{row.name}</h3>
                  <p>{row.what}</p>
                </div>
                <p className={s.price}>
                  {row.was ? (
                    <s>
                      <span className={s.sr}>Published price </span>
                      {row.was}
                    </s>
                  ) : null}
                  <b>{row.price}</b>
                </p>
              </li>
            ))}
          </ul>
          <div className={s.listFoot} data-a="rise" style={at(680)}>
            {data.offer ? <p>{data.offer}</p> : null}
            <More href="/pricing">Every price, and what each includes</More>
          </div>
        </div>
      </Seen>
    </section>
  );
}

function Close() {
  return (
    <section className={`${s.band} ${s.ink}`} id="free-read" aria-labelledby="l7-close" data-l7-close>
      <Seen className={`${s.wrap} ${s.close}`}>
        <div className={s.closeText}>
          <h2 id="l7-close" data-a="rise">
            One read. <span>Then we stop.</span>
          </h2>
          <p className={s.lede} data-a="rise" style={at(120)}>
            {closePromise}
          </p>
          <div data-a="rise" style={at(240)}>
            <ReadForm id="close" tone="ink" promise="Free. A written reply within one business day." />
          </div>
          <p className={s.alt} data-a="rise" style={at(340)}>
            Prefer to talk first?{" "}
            <a href={call.href} {...(call.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              Book a call
            </a>
            <span aria-hidden="true"> · </span>
            <a href={`mailto:${email}`}>{email}</a>
          </p>
        </div>
        <div className={s.closeArt}>
          <LetterSent />
        </div>
      </Seen>
    </section>
  );
}

/** The homepage as one offer: the free read, told in seven episodes. */
export function Landing({ now }: { now: Date }) {
  return (
    <div className={s.page}>
      <Hero />
      <Cleanup />
      <Situation />
      <HowWeWork />
      <WhatWeBuild now={now} />
      <Work />
      <Products />
      <Needs now={now} />
      <People />
      <Prices now={now} />
      <Close />
      <MobileBar />
    </div>
  );
}
