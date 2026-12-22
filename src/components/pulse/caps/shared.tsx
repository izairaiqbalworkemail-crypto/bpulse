import type { ReactNode } from "react";
import Link from "next/link";
import type { Specialist } from "@/content/types";
import { offer } from "@/content/offer";
import { Portrait } from "@/components/pulse/Portrait";

/** A tick, for something that is included or true. */
export function Tick() {
  return (
    <svg viewBox="0 0 20 20" className="bpc-mark bpc-mark-yes" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="10" />
      <path d="M5.8 10.4l2.7 2.7 5.7-6" />
    </svg>
  );
}

/** A bar, for something that is excluded or not claimed. */
export function Bar() {
  return (
    <svg viewBox="0 0 20 20" className="bpc-mark bpc-mark-no" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="10" />
      <path d="M6 10h8" />
    </svg>
  );
}

/** A list where every line carries the same mark. */
export function MarkList({
  items,
  mark = "yes",
  label,
}: {
  items: readonly string[];
  mark?: "yes" | "no";
  label?: string;
}) {
  return (
    <ul className="bpc-marks" aria-label={label}>
      {items.map((item) => (
        <li key={item}>
          {mark === "yes" ? <Tick /> : <Bar />}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** One person, as a row that opens their profile. */
export function PersonRow({ person, note }: { person: Specialist; note?: ReactNode }) {
  return (
    <Link href={`/team/${person.id}`} className="bpc-person">
      <Portrait person={person} sizes="48px" className="bpc-person-face" />
      <span className="bpc-person-text">
        <span className="bpc-person-name">{person.name}</span>
        <span className="bpc-person-role">{note ?? person.role}</span>
      </span>
      <span className="bpc-person-go" aria-hidden="true">
        →
      </span>
    </Link>
  );
}

/** The last thing on a page: the free Read first, then the Check. */
export function CapsClose({ line }: { line: string }) {
  const price = `$${offer.check.price.toLocaleString("en-US")}`;
  return (
    <section className="bp-shell bpc-end" aria-label="The Read">
      <div className="bpc-end-card">
        <div className="bpc-end-text">
          <p className="bpc-end-label">The Read · Free</p>
          <p className="bpc-end-line">{line}</p>
        </div>
        <div className="bpc-end-act">
          <Link href="/read" className="bp-btn bp-btn-pulse">
            Get my free read
            <span className="bp-btn-arrow" aria-hidden="true">
              →
            </span>
          </Link>
          <Link href="/check" className="bpc-end-alt">
            Or reserve the Check · {price}
          </Link>
        </div>
      </div>
    </section>
  );
}
