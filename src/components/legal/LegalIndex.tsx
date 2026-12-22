"use client";

import { useEffect, useState } from "react";

export type LegalIndexItem = {
  href: string;
  id: string;
  label: string;
};

/** The section index of a reading page. It follows the reader down the text. */
export function LegalIndex({
  items,
}: Readonly<{ items: readonly LegalIndexItem[] }>) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0) return;
    const nodes = items
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => Boolean(node));
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.15, 0.4, 0.7] },
    );

    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="Sections" className="bps-index legal-chrome">
      <p className="bp-label">On this page</p>
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={item.href}
              className={item.id === active ? "is-on" : undefined}
              aria-current={item.id === active ? "location" : undefined}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
