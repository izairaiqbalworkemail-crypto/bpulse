"use client";

import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { useReveal } from "../people2/Reveal";
import styles from "./p2.module.css";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

const noop = () => () => {};
/** False on the server and during hydration, true afterwards. */
function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/**
 * Marks its element "wait" while it is still below the viewport and "in" once
 * it arrives. The motion lives in the stylesheet. Nothing is ever hidden
 * without JavaScript, before the visitor scrolls, under reduced motion, or
 * when already on screen (see useReveal).
 */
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

/**
 * Tabs with every panel rendered and stacked in one grid cell, so switching
 * moves nothing on the page. Without JavaScript the page's noscript rule
 * hides the tabs and lays the panels out one after another.
 */
export function Switcher({
  label,
  variant,
  tabs,
  panels,
  lead,
  foot,
  start = 0,
}: Readonly<{
  label: string;
  variant: "pick" | "days" | "verdict";
  tabs: readonly ReactNode[];
  panels: readonly ReactNode[];
  lead?: ReactNode;
  foot?: ReactNode;
  start?: number;
}>) {
  const [on, setOn] = useState(start);
  const base = useId();
  const reduce = useReducedMotion();
  const hydrated = useHydrated();

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp";
    if (!forward && !back) return;
    event.preventDefault();
    const next = (index + (forward ? 1 : -1) + tabs.length) % tabs.length;
    setOn(next);
    document.getElementById(`${base}-t-${next}`)?.focus();
  };

  const list = (
    <div role="tablist" aria-label={label} className={styles.tabs} data-p2-tabs="">
      {tabs.map((tab, index) => {
        const active = index === on;
        return (
          <button
            key={index}
            type="button"
            role="tab"
            id={`${base}-t-${index}`}
            aria-selected={active}
            aria-controls={`${base}-p-${index}`}
            tabIndex={active ? 0 : -1}
            data-on={active ? "" : undefined}
            className={styles.tab}
            style={{ "--i": index } as CSSProperties}
            onClick={() => setOn(index)}
            onKeyDown={(event) => onKey(event, index)}
          >
            {active ? (
              reduce ? (
                <span className={styles.tabGlow} aria-hidden="true" />
              ) : (
                <motion.span
                  layoutId={`${base}-glow`}
                  className={styles.tabGlow}
                  aria-hidden="true"
                  transition={{ type: "spring", stiffness: 380, damping: 36 }}
                />
              )
            ) : null}
            {tab}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={styles.switch} data-variant={variant}>
      {lead || foot ? (
        <div className={styles.pickLead}>
          {lead}
          {list}
          {foot}
        </div>
      ) : (
        list
      )}
      <div className={styles.stack}>
        {panels.map((panel, index) => {
          const active = index === on;
          return (
            <div
              key={index}
              role="tabpanel"
              id={`${base}-p-${index}`}
              aria-labelledby={`${base}-t-${index}`}
              data-p2-panel=""
              data-on={active ? "" : undefined}
              inert={hydrated && !active}
              className={styles.stackPanel}
            >
              {panel}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * A native disclosure, so it opens without JavaScript, with aria-expanded
 * kept in step on its summary.
 */
export function Fold({
  summary,
  children,
  className,
  summaryClassName,
  bodyClassName,
  name,
  style,
}: Readonly<{
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  summaryClassName?: string;
  bodyClassName?: string;
  /** Disclosures sharing a name close each other. */
  name?: string;
  style?: CSSProperties;
}>) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className={cx(styles.fold, className)}
      name={name}
      style={style}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className={summaryClassName} aria-expanded={open}>
        {summary}
      </summary>
      <div className={cx(styles.foldBody, bodyClassName)}>{children}</div>
    </details>
  );
}
