import type { ReactNode } from "react";
import Link from "next/link";
import { legalOwner } from "@/content/documents";

export function legalTitle(name: string) {
  // "TERMS OF SERVICE" → "Terms of Service", not "Terms Of Service".
  const small = new Set(["of", "the", "and", "or", "for", "to", "in", "on", "a", "an"]);
  return name
    .toLowerCase()
    .split(" ")
    .map((word, index) =>
      index > 0 && small.has(word)
        ? word
        : word.replace(/\b\w/g, (char) => char.toUpperCase()),
    )
    .join(" ");
}

export function LegalPlain({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="bps-plain">
      <p className="bp-label">In plain terms</p>
      <p className="bps-plain-text">{children}</p>
    </div>
  );
}

export function LegalClause({
  number,
  children,
}: Readonly<{ number: string; children: ReactNode }>) {
  return (
    <li className="bps-clause">
      <span className="bps-clause-n">{number}</span>
      <p>{children}</p>
    </li>
  );
}

export function LegalOwnerLine() {
  return (
    <p className="bps-owner">
      Legal owner:{" "}
      <Link href="/team/hamza" className="bp-name">
        {legalOwner.name}
      </Link>
      . {legalOwner.line}{" "}
      <a href={`mailto:${legalOwner.email}`}>{legalOwner.email}</a>
      {"."}
    </p>
  );
}

/** The section index on a narrow screen: folded away until asked for. */
export function LegalJump({
  items,
}: Readonly<{ items: readonly { href: string; label: string }[] }>) {
  return (
    <details className="bps-jump legal-chrome">
      <summary>On this page</summary>
      <nav aria-label="On this page">
        <ol>
          {items.map((item) => (
            <li key={item.href}>
              <a href={item.href}>{item.label}</a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}
