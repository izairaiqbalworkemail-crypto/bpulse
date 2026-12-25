import Link from "next/link";
import { stages, timings } from "@/components/start/builder-logic";
import { brand } from "@/config/brand";
import { aboutWhere } from "@/content/about";
import { studioAddresses } from "@/content/addresses";
import { bookingUrl } from "@/content/booking";
import { BUDGET_BANDS } from "@/content/budgets";
import { affiliationOf, getSpecialist, specialists } from "@/content/specialists";
import type { Referral } from "@/lib/intake/origin";
import { Portrait } from "../Portrait";
import { Arrow, Reveals } from "./bits";
import { Clock } from "./Clock";
import { Reach, type Way } from "./Reach";
import { teamHref } from "./routes";
import c from "./c4.module.css";
import s from "./contact.module.css";

/* Shown when scripts are off: every way to reach the studio at once. */
const withoutScripts = `[data-c4-panel][hidden]{display:grid!important}`;

/** Past and proposed associations are not put forward as people who answer. */
const notOffered = new Set(["Past association", "Proposed collaboration", "Independent practice"]);

export function ContactPage({ referral, way }: { referral?: Referral; way: Way }) {
  const reader = getSpecialist("aneeb");
  const utc = aboutWhere.find((row) => row.fact.startsWith("UTC"));
  const reply = aboutWhere.find((row) => row.note.includes("hears back"))?.fact.toLowerCase() ?? "one business day";
  const inboxes = studioAddresses.filter((address) => address.email.endsWith("@bpulse.dev")).slice(0, 3);
  const others = specialists
    .filter((person) => person.id !== reader.id && person.email && !notOffered.has(affiliationOf(person)))
    .sort((x, y) => Number(Boolean(y.photo)) - Number(Boolean(x.photo)));
  const people = [reader, ...others].slice(0, 4);

  return (
    <div className={`bp-page ${c.page}`}>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>

      <section className={s.top} aria-labelledby="c4-contact">
        <div className={c.wrap}>
          <header className={s.head}>
            <h1 id="c4-contact" className={c.h1}>
              Talk to <em>a person.</em>
            </h1>
            <p className={c.lede}>
              Pick the way that suits you. {reader.name.split(" ")[0]} reads it within {reply}, and a
              person replies from a real inbox.
            </p>
          </header>
          <Reach
            readerName={reader.name}
            readerRole={reader.role}
            readerFace={<Portrait person={reader} sizes="64px" />}
            referral={referral}
            email={brand.contact.email}
            reply={reply}
            inboxes={inboxes}
            stages={stages.map((stage) => stage.label)}
            timings={timings}
            budgets={BUDGET_BANDS}
            initial={way}
            bookingUrl={bookingUrl}
          />
        </div>
      </section>

      <section className={`${c.sec} ${c.tint}`} aria-labelledby="c4-awake">
        <div className={c.wrap}>
          <h2 id="c4-awake" className={c.h2} data-rv="">
            When are <em>we awake?</em>
          </h2>
          <div data-rv="">
            <Clock offset={utc?.fact ?? "UTC+5"} note={utc?.note ?? "Lahore time"} />
          </div>
        </div>
      </section>

      <section className={c.sec} aria-labelledby="c4-readers">
        <div className={c.wrap}>
          <h2 id="c4-readers" className={c.h2} data-rv="">
            Read by a person, <em>answered by name.</em>
          </h2>
          <ul className={s.people}>
            {people.map((person, n) => (
              <li key={person.id} data-tone={n % 4} data-rv="" style={{ transitionDelay: `${n * 80}ms` }}>
                <Link href={teamHref(person.id)}>
                  <span className={s.face}>
                    <Portrait person={person} sizes="(max-width: 700px) 44vw, 340px" />
                  </span>
                  <span className={s.who}>
                    <b>{person.name}</b>
                    <span>{person.role}</span>
                  </span>
                  <i aria-hidden="true">
                    <Arrow />
                  </i>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Reveals />
    </div>
  );
}
