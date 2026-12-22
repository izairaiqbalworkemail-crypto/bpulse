"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * The action that stays within reach on a phone. It steps aside while the
 * offer in the header, or the end of the page, is on screen, so it never
 * doubles a button that is already visible. Without script it simply stays.
 */
export function BuyBar({
  href,
  name,
  price,
  terms,
  watch,
}: {
  href: string;
  name: string;
  price: string;
  terms: string;
  /** Ids of the elements that make the bar unnecessary while visible. */
  watch: string[];
}) {
  const [state, setState] = useState<"idle" | "on" | "off">("idle");

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setState("on"));
      return () => cancelAnimationFrame(frame);
    }
    const nodes = watch
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => node !== null);
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setState(visible.size > 0 ? "off" : "on");
    });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [watch]);

  return (
    <div className="bpm-bar" data-state={state}>
      <p className="bpm-bar-text">
        <span className="bpm-bar-price">{price}</span>
        <span className="bpm-bar-terms">{terms}</span>
      </p>
      <Link
        href={href}
        className="bp-btn bp-btn-pulse"
        aria-label={`Start this: ${name}`}
        tabIndex={state === "off" ? -1 : undefined}
      >
        Start this
        <span className="bp-btn-arrow" aria-hidden="true">
          →
        </span>
      </Link>
    </div>
  );
}
