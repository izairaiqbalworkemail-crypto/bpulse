import Link from "next/link";
import { getLot } from "@/content/lots";
import { Faces } from "./Faces";
import { Poster } from "./Poster";

/** Five projects on the shelf, the strongest in the middle. */
const shelf = ["myusta", "deepidv", "sully", "mythos-archive", "wearmeout"].map(getLot);

/** Clients whose own public listing or named founder backs the engagement. */
const clients = ["sully", "deepidv", "myusta", "mythos-archive", "wearmeout", "sba504"].map(getLot);

/**
 * The hero. The claim, then the evidence in the same view: a shelf of real
 * projects, each cover an original drawing of what the product is, each
 * carrying the faces of the people who built it.
 */
export function Hero() {
  return (
    <section className="bp-hero" aria-labelledby="bp-hero-title">
      <div className="bp-shell bp-hero-copy">
        <p className="bp-hero-tag">Independent engineering studio · Lahore</p>
        <h1 id="bp-hero-title" className="bp-hero-title">
          Great products begin with <span>the right people.</span>
        </h1>
        <p className="bp-hero-lede">
          An independent engineering studio building AI, web and mobile
          products with people who take ownership.
        </p>
        <div className="bp-hero-actions">
          <Link href="/start" className="bp-btn bp-btn-pulse">
            Start a project
            <span className="bp-btn-arrow" aria-hidden="true">
              →
            </span>
          </Link>
          <Link href="/team" className="bp-btn bp-btn-quiet">
            Meet the engineers
          </Link>
        </div>
      </div>

      <ul className="bp-shelf" aria-label="Projects we have worked on">
        {shelf.map((lot) => (
          <li key={lot.slug} className="bp-shelf-item">
            <Link href={`/work/${lot.slug}`} className="bp-cover">
              <span className="bp-cover-art">
                <Poster lot={lot} />
              </span>
              <span className="bp-cover-meta">
                <span className="bp-cover-kind">Built by</span>
                <Faces lot={lot} />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="bp-clients">
        <div className="bp-shell bp-clients-inner">
          <p>Engineering for</p>
          <ul>
            {clients.map((lot) => (
              <li key={lot.slug}>
                <Link href={`/work/${lot.slug}`}>{lot.client}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
