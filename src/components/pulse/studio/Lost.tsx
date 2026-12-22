import type { ReactNode } from "react";
import Link from "next/link";
import { LostArt } from "./art";

const ways = [
  { label: "Work", href: "/work", note: "Products we have built, extended and run" },
  { label: "People", href: "/team", note: "The engineers, each with a public profile" },
  { label: "Capabilities", href: "/missions", note: "What we do, who does it and the published price" },
  { label: "Products", href: "/products", note: "The two systems we built for ourselves" },
] as const;

/**
 * The page for an address that leads nowhere, and for a page that failed:
 * what happened, the one action, and the four places a visitor most likely
 * wanted.
 */
export function Lost({
  label,
  title,
  dek,
  action,
}: Readonly<{
  label: string;
  title: ReactNode;
  dek: string;
  action?: ReactNode;
}>) {
  return (
    <div className="bp-page bps bps-lost">
      <div className="bp-shell bps-lost-in">
        <div className="bps-lost-say">
          <LostArt />
          <p className="bp-label">{label}</p>
          <h1 className="bps-h1">{title}</h1>
          <p className="bps-read-lede">{dek}</p>
          <div className="bps-lost-acts">
            {action}
            <Link href="/start" className="bp-btn bp-btn-pulse">
              Start a project
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/" className="bp-link">
              Back home
            </Link>
          </div>
        </div>

        <nav className="bps-lost-ways" aria-label="Where to go from here">
          <ul>
            {ways.map((way) => (
              <li key={way.href}>
                <Link href={way.href}>
                  <span>
                    <span className="bps-lost-way">{way.label}</span>
                    <span className="bps-lost-note">{way.note}</span>
                  </span>
                  <span className="bps-lost-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
