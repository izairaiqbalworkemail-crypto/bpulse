import Link from "next/link";
import { ladder } from "@/content/ladder";
import { stats } from "@/content/knowledge";
import { products, productStatusLabel } from "@/content/products";
import { getSpecialist } from "@/content/specialists";
import { Portrait } from "../Portrait";
import { Browser, Phone } from "./Browser";
import { plainRung, type OfferPrices } from "./copy";
import s from "./Stage.module.css";

const [relay, clipdesk] = products;
const crew = ["aneeb", "fizza", "moiz", "hamza", "madiha"].map(getSpecialist);
const slice = ladder.find((rung) => rung.id === "slice")!;
const read = ladder[0];

/** The hero composition: the two products the studio runs, the people, one price. */
export function Stage({ prices }: { prices: OfferPrices | null }) {
  const price = prices?.[slice.id] ?? null;
  return (
    <div className={s.stage}>
      <span className={s.disc} aria-hidden />
      <span className={s.ring} aria-hidden />

      <a href="#products" className={`${s.layer} ${s.back}`} aria-label={`${clipdesk.name}: ${productStatusLabel[clipdesk.status]}`}>
        <span className={s.move}>
          <Browser
            host={clipdesk.site.host}
            src={clipdesk.views[0].src}
            alt={clipdesk.views[0].alt}
            sizes="(max-width: 760px) 82vw, (max-width: 1100px) 70vw, 640px"
            lead
          />
        </span>
      </a>

      <a href="#products" className={`${s.layer} ${s.front}`} aria-label={`${relay.name}: ${productStatusLabel[relay.status]}`}>
        <span className={s.move}>
          <Browser
            dark
            host={relay.site.host}
            src={relay.views[0].src}
            alt={relay.views[0].alt}
            sizes="(max-width: 760px) 60vw, (max-width: 1100px) 46vw, 420px"
          />
          <span className={s.live}>
            <i aria-hidden />
            {relay.name} · {productStatusLabel[relay.status].split(" · ")[0]}
          </span>
        </span>
      </a>

      <span className={`${s.layer} ${s.hand}`}>
        <span className={s.move}>
          <Phone src={relay.mobile.src} alt={relay.mobile.alt} sizes="(max-width: 760px) 24vw, 150px" />
        </span>
      </span>

      <Link href="/team" className={`${s.layer} ${s.crew}`}>
        <span className={s.move}>
          <span className={s.faces}>
            {crew.map((person) => (
              <Portrait key={person.id} person={person} sizes="44px" />
            ))}
          </span>
          <span className={s.crewText}>
            <strong>{stats.people} engineers</strong>
            <span>Public profiles</span>
          </span>
        </span>
      </Link>

      <a href="#pricing" className={`${s.layer} ${s.ticket}`}>
        <span className={s.move}>
          <span className={s.ticketTop}>{plainRung[slice.id]}</span>
          <span className={s.ticketPrice}>
            {price ? (
              <>
                <strong>
                  <span className="bp-sr">Launch offer price </span>
                  {price.offer}
                </strong>
                <s>
                  <span className="bp-sr">Published price </span>
                  {price.original}
                </s>
              </>
            ) : (
              <strong>{slice.price}</strong>
            )}
          </span>
          <span className={s.ticketFoot}>{slice.meter} · fixed price</span>
        </span>
      </a>
    </div>
  );
}

const facts = [
  { figure: String(stats.people), label: "engineers, each with a public profile" },
  { figure: String(products.length), label: "products we built and run" },
  { figure: String(stats.studies), label: "engineering studies you can read" },
  { figure: read.price, label: `first project review, in ${read.meter.toLowerCase()}` },
];

/** Plain facts, counted from the content modules. Static figures. */
export function Facts() {
  return (
    <ul className={s.facts}>
      {facts.map((fact) => (
        <li key={fact.label}>
          <strong>{fact.figure}</strong>
          <span>{fact.label}</span>
        </li>
      ))}
    </ul>
  );
}
