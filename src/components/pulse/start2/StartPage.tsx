import Link from "next/link";
import { brand } from "@/config/brand";
import { activeOffer, offerEndLabel } from "@/content/launch-offer";
import type { Referral } from "@/lib/intake/origin";
import { Trail } from "@/components/Trail";
import { MissionBuilder } from "@/components/start/MissionBuilder";
import { Arrow } from "../people2/ActionBar";
import page from "../people2/people.module.css";
import { OfferStage } from "./OfferStage";
import s from "./start.module.css";

/**
 * Start a project, redesigned around the existing brief builder. The builder
 * (questions, validation, consent, download, submission) is imported as it is;
 * this file and its stylesheet only change how it is presented.
 */
export function StartPage({ referral }: { referral?: Referral }) {
  const query = referral ? `?${new URLSearchParams(referral.origin)}` : "";
  const offer = activeOffer();
  return (
    <div className={`bp-page ${page.page} ${s.start}`}>
      <div className="bp-shell">
        <Trail items={[{ name: "Start a project" }]} />
      </div>
      <OfferStage
        offer={offer ? { headline: offer.headline, endLabel: offerEndLabel(offer) } : null}
        title={
          <div className={s.title}>
            <h1>Start a project</h1>
            {referral ? <p>Starting from {referral.referral}</p> : null}
          </div>
        }
      >
        <MissionBuilder key={query} referral={referral} />
      </OfferStage>
      <p className={`bp-shell ${s.study}`}>
        A project shown beside a recommendation is an engineering study: a
        pattern, not a client delivery.
      </p>

      <nav className={`bp-shell ${s.other}`} aria-label="Other ways to start">
        <p>Prefer to talk first?</p>
        <ul>
          <li>
            <Link href={`/contact${query}`}>
              Write a note <Arrow />
            </Link>
          </li>
          <li>
            <Link href={`/read${query}`}>
              Get a free review <Arrow />
            </Link>
          </li>
          <li>
            <a href={`mailto:${brand.contact.email}`}>
              {brand.contact.email} <Arrow />
            </a>
          </li>
        </ul>
      </nav>
    </div>
  );
}
