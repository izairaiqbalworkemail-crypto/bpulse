"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { FIELD_EVENT } from "./Board";
import { FieldIcon } from "./icons";
import s from "./i5.module.css";

type Tab = { id: string; short: string; records: number };

/**
 * The field selector. Every panel is rendered on the server and stays in the
 * document; this only decides which one is shown and keeps the address in step.
 */
export function Explorer({
  tabs,
  initial,
  panels,
}: {
  tabs: Tab[];
  initial: string;
  panels: { id: string; node: ReactNode }[];
}) {
  const [active, setActive] = useState(initial);
  const rail = useRef<HTMLDivElement>(null);

  /* On a phone the selector scrolls sideways: keep the chosen field in view. */
  const centre = (id: string) => {
    const box = rail.current;
    const tab = box?.querySelector<HTMLElement>(`[data-tab="${id}"]`);
    if (tab && box)
      box.scrollTo({ left: tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2 });
  };

  const choose = (id: string) => {
    setActive(id);
    const url = new URL(window.location.href);
    url.searchParams.set("field", id);
    url.hash = "";
    window.history.replaceState(null, "", url);
    centre(id);
  };

  useEffect(() => {
    centre(initial);
  }, [initial]);

  useEffect(() => {
    const onField = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      if (tabs.some((t) => t.id === id)) choose(id);
    };
    window.addEventListener(FIELD_EVENT, onField);
    return () => window.removeEventListener(FIELD_EVENT, onField);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs]);

  const onKey = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const i = tabs.findIndex((t) => t.id === active);
    const next = tabs[(i + step + tabs.length) % tabs.length].id;
    choose(next);
    rail.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  };

  return (
    <div className={s.explorer} data-active={active}>
      <div
        className={s.tabs}
        role="tablist"
        aria-label="Choose a field"
        ref={rail}
        onKeyDown={onKey}
      >
        {tabs.map((tab) => (
          <a
            key={tab.id}
            role="tab"
            href={`?field=${tab.id}#fields`}
            id={`tab-${tab.id}`}
            data-tab={tab.id}
            aria-selected={tab.id === active}
            aria-controls={`field-${tab.id}`}
            tabIndex={tab.id === active ? 0 : -1}
            className={s.tab}
            onClick={(event) => {
              event.preventDefault();
              choose(tab.id);
            }}
          >
            <FieldIcon id={tab.id} className={s.tabIcon} />
            <span>{tab.short}</span>
            <small>{tab.records}</small>
          </a>
        ))}
      </div>
      {panels.map((panel) => (
        <div
          key={panel.id}
          id={`field-${panel.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${panel.id}`}
          data-panel=""
          data-shown={panel.id === active || undefined}
          className={s.panel}
        >
          {panel.node}
        </div>
      ))}
    </div>
  );
}

/** One "Show all" for a short list. Without scripts the page shows everything. */
export function Reveal({ children, label }: { children: ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div data-open={open || undefined} className={s.reveal}>
      {children}
      <button
        type="button"
        className={s.toggle}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Show fewer" : label}
      </button>
    </div>
  );
}

/** The start sequence: steps in order, one shown at a time. */
export function Steps({
  steps,
}: {
  steps: { id: string; name: string; price: ReactNode; node: ReactNode }[];
}) {
  const [active, setActive] = useState(steps[0].id);
  const index = steps.findIndex((step) => step.id === active);
  return (
    <div className={s.steps} data-active={active}>
      <div className={s.stepRail} role="tablist" aria-label="How work starts">
        <span className={s.stepLine} aria-hidden="true">
          <i style={{ transform: `scaleX(${index / (steps.length - 1)})` }} />
        </span>
        {steps.map((step, i) => (
          <button
            key={step.id}
            type="button"
            role="tab"
            id={`step-tab-${step.id}`}
            aria-selected={step.id === active}
            aria-controls={`step-${step.id}`}
            data-done={i <= index || undefined}
            className={s.step}
            onClick={() => setActive(step.id)}
          >
            <span className={s.stepDot} aria-hidden="true">
              {i + 1}
            </span>
            <span className={s.stepName}>{step.name}</span>
            <span className={s.stepPrice}>{step.price}</span>
          </button>
        ))}
      </div>
      {steps.map((step) => (
        <div
          key={step.id}
          id={`step-${step.id}`}
          role="tabpanel"
          aria-labelledby={`step-tab-${step.id}`}
          data-panel=""
          data-shown={step.id === active || undefined}
          className={s.stepPanel}
        >
          {step.node}
        </div>
      ))}
    </div>
  );
}
