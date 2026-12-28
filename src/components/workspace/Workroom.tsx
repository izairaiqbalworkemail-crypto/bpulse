import Link from "next/link";
import type { ReactNode } from "react";

import { Icon } from "./Icon";
import styles from "@/app/workspace/workspace.module.css";

/** The page masthead. Sits on the ground, never inside a box. */
export function Masthead({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow: ReactNode;
  title: string;
  lede?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className={styles.masthead}>
      <p className={styles.mastheadEyebrow}>{eyebrow}</p>
      <h1 className={styles.mastheadTitle}>{title}</h1>
      {lede ? <p className={styles.mastheadLede}>{lede}</p> : null}
      {actions}
    </header>
  );
}

const STAGES = ["Scoping", "In progress", "Completed"] as const;

function stageIndex(stage: string): number {
  if (stage === "scoping") return 0;
  if (stage === "completed" || stage === "archived") return 2;
  return 1;
}

/**
 * The stage rail. Three factual stages from the engagement record, with the
 * current one marked. No invented percentage.
 */
export function StageRail({ stage }: { stage: string }) {
  const current = stageIndex(stage);
  const progress = (current / (STAGES.length - 1)) * 100;
  return (
    <div className={styles.stageRail} role="list" aria-label="Project stage">
      <span className={styles.stageLine} style={{ width: `${progress}%` }} aria-hidden="true" />
      {STAGES.map((label, index) => {
        const state =
          index < current ? styles.stageStepDone : index === current ? styles.stageStepCurrent : "";
        const value =
          index === current && stage === "paused"
            ? "Paused"
            : index < current
              ? "Complete"
              : index === current
                ? "Current"
                : "Next";
        return (
          <div key={label} className={`${styles.stageStep} ${state}`} role="listitem">
            <span className={styles.stageStepLabel}>{label}</span>
            <span className={styles.stageStepValue}>{value}</span>
          </div>
        );
      })}
    </div>
  );
}

/** The single coral action strip. One primary action, one clear verb. */
export function ActionStrip({
  label,
  text,
  href,
  action,
}: {
  label: string;
  text: string;
  href: string;
  action: string;
}) {
  return (
    <div className={styles.actionStrip} role="region" aria-label={label}>
      <div className={styles.actionStripMain}>
        <span className={styles.actionStripLabel}>{label}</span>
        <span className={styles.actionStripText}>{text}</span>
      </div>
      <Link className={styles.actionStripLink} href={href}>
        {action}
        <Icon name="arrow" />
      </Link>
    </div>
  );
}

/** A section header: a rule, a mono label, an optional link. */
export function SectionRule({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className={styles.sectionRule}>
      <h2 className={styles.sectionRuleTitle}>{title}</h2>
      {href && linkLabel ? (
        <Link className={styles.sectionRuleLink} href={href}>
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}
