"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { offerText } from "@/content/launch-offer";
import s from "./start.module.css";

type Seen = { name: string; was: string; now: string } | null;

/**
 * Holds the existing brief builder, untouched, and shows the launch offer
 * beside whatever published price the builder is currently showing.
 *
 * The builder owns its own state, so this reads the price it has rendered
 * (never a typed figure) and applies the offer with `offerText`.
 */
export function OfferStage({
  title,
  offer,
  children,
}: {
  title: ReactNode;
  /** Null when the offer is not running: nothing offer-related is rendered. */
  offer: { headline: string; endLabel: string } | null;
  children: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState<Seen>(null);
  const on = Boolean(offer);

  useEffect(() => {
    const node = stage.current;
    if (!node || !on) return;
    let last = "";
    const read = () => {
      const source = node.querySelector(
        ".sp-brief-price, .sp-match-price, .sp-match-empty .sp-match-name, .sp-sent-facts",
      );
      const text = source?.textContent ?? "";
      const price = text.match(/\$[\d,]+(?: to \$[\d,]+)?(?: per month)?/)?.[0] ?? "";
      const now = price ? offerText(price) : null;
      const name =
        node.querySelector(".sp-brief-price-note")?.textContent?.split(" · ")[0] ??
        (text.includes(" · ") && !text.startsWith("$") ? text.split(" · ")[0] : "");
      const key = name + price;
      if (key === last) return;
      last = key;
      setSeen(price && now ? { name: name.slice(0, 40), was: price, now } : null);
    };
    const observer = new MutationObserver(read);
    observer.observe(node, { subtree: true, childList: true, characterData: true });
    read();
    return () => observer.disconnect();
  }, [on]);

  return (
    <>
      <header className={`bp-shell ${s.top}`}>
        {title}
        {offer ? (
          <p className={s.offer} data-live={seen ? true : undefined}>
            <span className={s.offerDot} aria-hidden="true" />
            {seen ? (
              <>
                <span>
                  Launch offer{seen.name ? ` · ${seen.name}` : ""}
                </span>
                <span className={s.offerPrice}>
                  <s>{seen.was}</s> <b>{seen.now}</b>
                </span>
                <span>until {offer.endLabel}</span>
              </>
            ) : (
              <span>
                {offer.headline} until {offer.endLabel}
              </span>
            )}
          </p>
        ) : null}
      </header>
      <div ref={stage} className={`bp-shell ${s.stage}`}>
        {children}
      </div>
    </>
  );
}
