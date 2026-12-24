"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./e2.module.css";

/**
 * The one action, kept in reach on a phone. It appears once the first screen
 * has scrolled away and steps aside while its target (the form) is on screen.
 * It is an ordinary link: without JavaScript it simply never appears, and the
 * same action is in the page at the top and at the end.
 */
export function StickyBar({
  href,
  label,
  note,
}: Readonly<{ href: string; label: string; note: string }>) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const target = href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
    let targetSeen = false;
    const update = () => setOn(window.scrollY > window.innerHeight * 0.7 && !targetSeen);
    const observer =
      target && "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            targetSeen = entries.some((entry) => entry.isIntersecting);
            update();
          })
        : null;
    if (target) observer?.observe(target);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [href]);

  return (
    <div className={s.bar} data-on={on ? "" : undefined} inert={!on}>
      <span>{note}</span>
      <a href={href}>
        {label}
        <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}

/**
 * The project, start to finish, as one scroll. Every stage is a card in the
 * page (server-rendered, readable without JavaScript). On a wide screen a
 * pinned panel beside the cards shows the scene for whichever stage is at
 * the middle of the window, and a rising meter shows how far along it is.
 */
export function Journey({
  scenes,
  children,
}: Readonly<{
  /** One scene per stage, in order. */
  scenes: readonly ReactNode[];
  /** The cards. Each stage card carries data-stage={index}. */
  children: ReactNode;
}>) {
  const [on, setOn] = useState(0);
  const trail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = trail.current;
    if (!root || !("IntersectionObserver" in window)) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-stage]"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setOn(Number((entry.target as HTMLElement).dataset.stage));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = trail.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>("[data-stage]").forEach((card) => {
      if (Number(card.dataset.stage) === on) card.dataset.on = "";
      else delete card.dataset.on;
    });
  }, [on]);

  return (
    <div className={s.journey}>
      <div className={s.stage} aria-hidden="true">
        <div className={s.stagePin}>
          <div className={s.sceneStack}>
            {scenes.map((scene, index) => (
              <div key={index} className={s.sceneSlot} data-on={index === on ? "" : undefined}>
                {scene}
              </div>
            ))}
          </div>
          <div className={s.meter} style={{ "--n": scenes.length } as CSSProperties}>
            {scenes.map((_, index) => (
              <i
                key={index}
                style={{ "--i": index } as CSSProperties}
                data-done={index < on ? "" : undefined}
                data-on={index === on ? "" : undefined}
              />
            ))}
          </div>
        </div>
      </div>
      <div ref={trail} className={s.trail}>
        {children}
      </div>
    </div>
  );
}

/* A repeatable, uneven take: bar heights that never change between renders. */
const wave = Array.from({ length: 44 }, (_, n) =>
  Math.round(22 + Math.abs(46 * Math.sin(n * 0.42) * Math.cos(n * 0.17) + 26 * Math.cos(n * 1.7))),
);

/**
 * What a product does, as its own four published steps. The drawing is an
 * illustration of the idea (a record handed along; a take being recorded and
 * marked) and is labelled as one: it is not the product's interface. Every
 * step is a button, so all four are readable without JavaScript.
 */
export function FlowDemo({
  kind,
  steps,
  label,
}: Readonly<{ kind: "relay" | "clipdesk"; steps: readonly string[]; label: string }>) {
  const [on, setOn] = useState(0);
  const last = steps.length - 1;

  return (
    <div className={s.demo}>
      <p className={s.demoTop}>
        <span>{label}</span>
        <span className={s.stamp}>Illustration</span>
      </p>

      {kind === "relay" ? (
        <div className={s.demoArt} style={{ "--on": on } as CSSProperties} aria-hidden="true">
          <span className={s.line}>
            <span className={s.lineFill} />
          </span>
          <span className={s.posts}>
            {steps.map((step, index) => (
              <i key={step} data-done={index <= on ? "" : undefined} />
            ))}
          </span>
          <span className={s.baton}>
            <span />
          </span>
        </div>
      ) : (
        <div
          className={s.demoArt}
          style={{ "--at": on < 2 ? 0 : on === 2 ? 62 : 100 } as CSSProperties}
          aria-hidden="true"
        >
          <span className={s.wave} data-idle={on < 2 ? "" : undefined}>
            {wave.map((height, index) => (
              <i
                key={index}
                style={{ "--h": height } as CSSProperties}
                data-done={on >= 2 && index / wave.length < (on === 2 ? 0.62 : 1) ? "" : undefined}
              />
            ))}
          </span>
          <span className={s.head} />
          <span className={s.count} data-on={on === 1 ? "" : undefined}>
            3 · 2 · 1
          </span>
          <span className={s.flag} data-on={on === last ? "" : undefined}>
            Marked
          </span>
        </div>
      )}

      <div className={s.demoTabs} role="group" aria-label={label}>
        {steps.map((step, index) => (
          <button
            key={step}
            type="button"
            className={s.demoTab}
            aria-pressed={index === on}
            onClick={() => setOn(index)}
          >
            <b>{index + 1}</b>
            {step}
          </button>
        ))}
      </div>
    </div>
  );
}
