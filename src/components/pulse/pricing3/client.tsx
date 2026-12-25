"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Glyph } from "@/components/pulse/pricing2/art";
import { useReveal } from "@/components/pulse/people2/Reveal";
import type { Step, Tier } from "./data";
import { Arrow, BookLink, PriceTag, Tick, cx } from "./parts";
import s from "./p3.module.css";

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** Marks a block so the stylesheet can bring it in as it arrives. */
export function Reveal({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref, 0.9);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. The price finder                                                 */
/* ------------------------------------------------------------------ */

/** Where the two colour discs rest for each choice: x, y in percent, scale. */
const discs: readonly (readonly [number, number, number, number, number, number])[] = [
  [215, -35, 1, -30, 345, 1],
  [180, -45, 0.8, -15, 350, 1.2],
  [235, -10, 1.15, -40, 330, 0.9],
  [150, -50, 1.05, 300, 350, 1.1],
  [240, -30, 1.4, -40, 365, 0.8],
  [200, -45, 0.9, 305, 340, 1.25],
];

export function Finder({
  steps,
  percent,
}: Readonly<{ steps: readonly Step[]; percent: number | null }>) {
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(false);
  const labelId = useId();
  const disc = discs[active % discs.length]!;

  return (
    <>
      <div className={s.choices} data-p3-js="">
        <p id={labelId} className={s.choicesLabel}>
          Where are you now?
        </p>
        <div role="group" aria-labelledby={labelId} className={s.choiceRow}>
          {steps.map((step, index) => (
            <button
              key={step.id}
              type="button"
              className={s.choice}
              aria-pressed={index === active}
              onClick={() => {
                setActive(index);
                setLive(true);
              }}
            >
              <span className={s.choiceDot} aria-hidden="true" />
              {step.need}
            </button>
          ))}
        </div>
      </div>

      <div
        className={s.stage}
        style={vars({
          "--ax": `${disc[0]}%`,
          "--ay": `${disc[1]}%`,
          "--as": disc[2],
          "--bx": `${disc[3]}%`,
          "--by": `${disc[4]}%`,
          "--bs": disc[5],
        })}
      >
        <span className={cx(s.disc, s.discA)} aria-hidden="true" />
        <span className={cx(s.disc, s.discB)} aria-hidden="true" />
        <span className={s.ring} aria-hidden="true" />
        <div className={s.tickets} aria-live={live ? "polite" : undefined}>
          {steps.map((step, index) => {
            const on = index === active;
            return (
              <article
                key={step.id}
                className={s.ticket}
                data-p3-ticket=""
                data-on={on ? "" : undefined}
                data-tone={step.tone}
                aria-hidden={live && !on ? true : undefined}
              >
                <div className={s.tMain}>
                  <header className={s.tHead}>
                    <span className={s.tGlyph}>
                      <Glyph id={step.id} />
                    </span>
                    <div>
                      <p className={s.tKicker}>
                        {step.id === "read" ? "Start free with" : "Start with"}
                      </p>
                      <h2 className={s.tName}>{step.name}</h2>
                    </div>
                    {step.price.was && percent ? (
                      <span className={s.stamp} aria-hidden="true">
                        <b>{percent}%</b>
                        off
                      </span>
                    ) : null}
                  </header>
                  <div className={s.tPrice}>
                    <PriceTag price={step.price} />
                    <span className={s.chip}>{step.meter}</span>
                  </div>
                  <ul className={s.tGets} aria-label="You receive">
                    {step.gets.map((item) => (
                      <li key={item}>
                        <Tick />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={s.tStub}>
                  <div className={s.tNext}>
                    <p className={s.tKicker}>{step.next ? "Leads to" : "Runs"}</p>
                    {step.next ? (
                      <p className={s.tNextName}>
                        {step.next.name}
                        <PriceTag price={step.next.price} />
                      </p>
                    ) : (
                      <p className={s.tNextName}>Until you do not need us</p>
                    )}
                  </div>
                  <Link href={step.href} className={s.tGo}>
                    See {step.name}
                    <Arrow />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 2. The ladder, as one path                                          */
/* ------------------------------------------------------------------ */

export function Journey({ steps }: Readonly<{ steps: readonly Step[] }>) {
  const [open, setOpen] = useState<string | null>(null);
  const [edge, setEdge] = useState<"start" | "middle" | "end">("start");
  const scroller = useRef<HTMLOListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const base = useId();

  const measure = () => {
    const node = scroller.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    setEdge(node.scrollLeft <= 4 ? "start" : node.scrollLeft >= max - 4 ? "end" : "middle");
  };

  const move = (direction: 1 | -1) => {
    const node = scroller.current;
    if (!node) return;
    const card = node.querySelector("li");
    const width = card ? card.getBoundingClientRect().width + 16 : node.clientWidth / 2;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollBy({ left: direction * width * 2, behavior: calm ? "auto" : "smooth" });
  };

  /* A mouse can drag the path sideways; touch scrolls it natively. */
  const down = (event: ReactPointerEvent<HTMLOListElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const node = event.currentTarget;
    if (node.scrollWidth <= node.clientWidth) return;
    drag.current = { x: event.clientX, left: node.scrollLeft, moved: false };
  };
  const during = (event: ReactPointerEvent<HTMLOListElement>) => {
    const state = drag.current;
    if (!state) return;
    const delta = event.clientX - state.x;
    if (!state.moved && Math.abs(delta) < 6) return;
    state.moved = true;
    event.currentTarget.dataset.dragging = "";
    event.currentTarget.scrollLeft = state.left - delta;
  };
  const up = (event: ReactPointerEvent<HTMLOListElement>) => {
    const node = event.currentTarget;
    const moved = drag.current?.moved;
    drag.current = null;
    delete node.dataset.dragging;
    if (moved) {
      // The click that ends a drag must not open a card.
      const stop = (click: Event) => click.stopPropagation();
      node.addEventListener("click", stop, { capture: true, once: true });
      window.setTimeout(() => node.removeEventListener("click", stop, { capture: true }), 0);
    }
  };

  return (
    <>
      <div className={s.arrows} data-p3-js="" data-edge={edge}>
        <button
          type="button"
          aria-label="Earlier steps"
          disabled={edge === "start"}
          onClick={() => move(-1)}
        >
          <span aria-hidden="true">←</span>
        </button>
        <button
          type="button"
          aria-label="Later steps"
          disabled={edge === "end"}
          onClick={() => move(1)}
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <ol
        ref={scroller}
        className={s.path}
        onScroll={measure}
        onPointerDown={down}
        onPointerMove={during}
        onPointerUp={up}
        onPointerLeave={up}
      >
        {steps.map((step) => {
          const isOpen = open === step.id;
          const panel = `${base}-${step.id}`;
          return (
            <li
              key={step.id}
              className={s.stop}
              data-tone={step.tone}
              data-id={step.id}
              data-open={isOpen ? "" : undefined}
            >
              <span className={s.rail} aria-hidden="true">
                <span className={s.node} />
              </span>
              <div className={s.card}>
                <button
                  type="button"
                  className={s.cardHead}
                  aria-expanded={isOpen}
                  aria-controls={panel}
                  onClick={(event) => {
                    const item = event.currentTarget.closest("li");
                    setOpen(isOpen ? null : step.id);
                    if (!isOpen && item) {
                      requestAnimationFrame(() =>
                        item.scrollIntoView({ block: "nearest", inline: "nearest" }),
                      );
                    }
                  }}
                >
                  <span className={s.cardTop}>
                    <span className={s.cardGlyph}>
                      <Glyph id={step.id} />
                    </span>
                    <span className={s.mark} aria-hidden="true" />
                  </span>
                  <span className={s.cardNeed}>{step.need}</span>
                  <span className={s.cardName}>{step.name}</span>
                  <PriceTag price={step.price} className={s.cardPrice} />
                  <span className={s.cardMeter}>{step.meter}</span>
                </button>
                <div id={panel} className={s.cardMore} data-p3-more="">
                  <p className={s.cardBody}>{step.body}</p>
                  {step.id === "standing" ? null : <p className={s.cardCredit}>{step.credit}</p>}
                  <Link href={step.href} className={s.cardGo}>
                    See {step.name}
                    <Arrow />
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 4. How paying works                                                 */
/* ------------------------------------------------------------------ */

export function PaySteps({ steps }: Readonly<{ steps: readonly string[] }>) {
  const last = steps.length - 1;
  /* Complete on the server, without JavaScript and under reduced motion. */
  const [active, setActive] = useState(last);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const stop = () => {
    window.clearInterval(timer.current);
    timer.current = undefined;
  };

  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setActive(0);
        timer.current = window.setInterval(() => {
          setActive((value) => {
            if (value >= last - 1) stop();
            return Math.min(value + 1, last);
          });
        }, 1500);
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [last]);

  return (
    <div ref={ref} className={s.payBox}>
      <ol className={s.payTrack} style={vars({ "--p": (active + 1) / steps.length })}>
        {steps.map((text, index) => (
          <li
            key={text}
            data-state={index < active ? "done" : index === active ? "on" : "todo"}
          >
            <button
              type="button"
              aria-current={index === active ? "step" : undefined}
              onClick={() => {
                stop();
                setActive(index);
              }}
            >
              <span className={s.payNode} aria-hidden="true">
                {index + 1}
              </span>
              <span className={s.payText}>
                <span className="bp-sr">Step {index + 1}: </span>
                {text}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={s.payNext}
        data-p3-js=""
        onClick={() => {
          stop();
          setActive((value) => (value >= last ? 0 : value + 1));
        }}
      >
        {active >= last ? "Play again" : "Next step"}
        <Arrow />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 5. After launch                                                     */
/* ------------------------------------------------------------------ */

export function ChairTiers({ tiers }: Readonly<{ tiers: readonly Tier[] }>) {
  const most = tiers.reduce((value, tier) => Math.max(value, tier.seats), 1);
  const [people, setPeople] = useState(3);
  const fit = tiers.find((tier) => people <= tier.seats) ?? tiers[tiers.length - 1];
  const id = useId();

  return (
    <div className={s.chair}>
      <div className={s.dial} data-p3-js="">
        <label htmlFor={id} className={s.dialLabel}>
          People on your team
          <output htmlFor={id} className={s.dialCount}>
            {people}
          </output>
        </label>
        <input
          id={id}
          className={s.range}
          type="range"
          min={1}
          max={most}
          step={1}
          value={people}
          style={vars({ "--v": most > 1 ? (people - 1) / (most - 1) : 1 })}
          onChange={(event) => setPeople(Number(event.currentTarget.value))}
        />
      </div>
      <ul className={s.tiers} aria-live="polite">
        {tiers.map((tier) => {
          const on = tier.id === fit?.id;
          return (
            <li key={tier.id} className={s.tier} data-fit={on ? "" : undefined}>
              <span className={s.tierFit} data-p3-js="" aria-hidden={!on}>
                Fits your team
              </span>
              <h3 className={s.tierName}>{tier.name}</h3>
              <PriceTag price={tier.price} className={s.tierPrice} />
              <p className={s.tierMeter}>{tier.meter}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The slim action that follows a phone down the page                  */
/* ------------------------------------------------------------------ */

export function StickyBook({
  href,
  external,
  label,
  watch,
  end,
}: Readonly<{
  href: string;
  external: boolean;
  label: string;
  /** Ids of the page's own actions: the bar steps aside while one is on screen. */
  watch: readonly string[];
  /** Id of the marker at the end of the page: the bar leaves once it is passed. */
  end: string;
}>) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const seen = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const past = entry.target.id === end && entry.boundingClientRect.top < 0;
        seen.set(entry.target, entry.isIntersecting || past);
      }
      setShow(![...seen.values()].some(Boolean));
    });
    for (const id of [...watch, end]) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [watch, end]);

  return (
    <div className={s.sticky} data-show={show ? "" : undefined}>
      <BookLink
        href={href}
        external={external}
        label={label}
        className={cx("bp-btn-pulse", s.stickyBtn)}
      />
    </div>
  );
}
