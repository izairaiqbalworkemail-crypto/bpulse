import Link from "next/link";
import type { Lot } from "@/content/types";
import { figureDisclaimer } from "@/content/lots";
import { offer } from "@/content/offer";
import { cta } from "@/config/site";
import { Faces } from "@/components/pulse/Faces";
import { Portrait } from "@/components/pulse/Portrait";
import { Poster } from "@/components/pulse/Poster";
import { caseCredits, firstNames, statusOf, type CaseCredit } from "./data";
import { facetsOf } from "./facets";

/**
 * The faces on a project. Where nobody's profile names the client, the named
 * owner of the engagement is shown alone.
 */
export function Builders({ lot, max = 4 }: { lot: Lot; max?: number }) {
  const credits = caseCredits(lot);
  const faces = <Faces lot={lot} max={max} />;
  return (
    <p className="bpw-builders">
      <span className="bp-sr">Built by </span>
      {credits.length > 1 ? (
        faces
      ) : (
        <span className="bp-faces">
          <Portrait person={credits[0].person} sizes="30px" />
        </span>
      )}
      <span className="bpw-builders-names">{firstNames(credits)}</span>
    </p>
  );
}

export function StatusChip({ lot }: { lot: Lot }) {
  const status = statusOf(lot);
  if (!status) return null;
  return <span className="bp-chip bp-chip-mint">{status}</span>;
}

/** A project in the collection: its cover, what it is, our part, who built it. */
export function ProjectCard({ lot }: { lot: Lot }) {
  const tag = figureDisclaimer(lot);
  const parts = facetsOf(lot.slug).contribution;
  return (
    <article className="bpw-card">
      <div className="bpw-card-art">
        <Poster lot={lot} />
      </div>
      <div className="bpw-card-body">
        <div className="bpw-card-top">
          <h3 className="bpw-card-title">
            <Link href={`/work/${lot.slug}`} className="bpw-card-link">
              {lot.client}
            </Link>
          </h3>
          <StatusChip lot={lot} />
        </div>
        <p className="bpw-card-text">{lot.summary}</p>
        {parts.length > 0 ? (
          <p className="bpw-card-part">
            <strong>Our part</strong>
            {parts.join(" · ")}
          </p>
        ) : null}
        <div className="bpw-card-foot">
          <Builders lot={lot} />
          {tag ? <span className="bpw-tag">{tag}</span> : null}
        </div>
      </div>
    </article>
  );
}

/** One person on a project: who they are, and what they did on it. */
export function PersonCard({ credit }: { credit: CaseCredit }) {
  const { person, line, capability, lead } = credit;
  return (
    <Link href={`/team/${person.id}`} className="bpw-person">
      <Portrait
        person={person}
        sizes="(max-width: 720px) 76px, 260px"
        className="bpw-person-face"
      />
      <span className="bpw-person-body">
        <span className="bpw-person-top">
          <span className="bpw-person-name">{person.name}</span>
          {lead ? <span className="bp-chip bp-chip-mist">Lead</span> : null}
        </span>
        <span className="bpw-person-role">
          {[person.role, capability].filter(Boolean).join(" · ")}
        </span>
        {line ? <span className="bpw-person-did">{line}</span> : null}
        <span className="bpw-person-go">
          Profile <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}

/** The way in, offered at the end of every work page. */
export function WorkCta({ title, text }: { title: string; text: string }) {
  const price = `$${offer.check.price.toLocaleString("en-US")}`;
  return (
    <section className="bpw-cta" aria-labelledby="bpw-cta-title">
      <div className="bp-shell">
        <div className="bpw-cta-card">
          <div className="bpw-cta-text">
            <h2 id="bpw-cta-title" className="bpw-cta-title">
              {title}
            </h2>
            <p>{text}</p>
          </div>
          <div className="bpw-cta-actions">
            <Link href={cta.href} className="bp-btn bpw-cta-btn">
              {cta.label}
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/check" className="bpw-cta-link">
              Or reserve the Check · {price}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
