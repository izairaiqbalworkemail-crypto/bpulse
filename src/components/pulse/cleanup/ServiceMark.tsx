import s from "./service-mark.module.css";

/**
 * Service mark for Vibe Code Cleanup: two invoice plates that start out of
 * register, then lock. The coral block is the unmatched amount.
 */
export function ServiceMark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <svg
      className={[s.mark, className].filter(Boolean).join(" ")}
      data-on-dark={onDark || undefined}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <rect className={s.back} x="18" y="8" width="32" height="44" rx="5" />
      <rect className={s.front} x="12" y="12" width="32" height="44" rx="5" />
      <rect className={s.line} x="19" y="22" width="18" height="3" rx="1.5" />
      <rect className={s.line} x="19" y="29" width="14" height="3" rx="1.5" />
      <rect className={s.line} x="19" y="36" width="16" height="3" rx="1.5" />
      <rect className={s.gap} x="19" y="45" width="9" height="4" rx="1.5" />
    </svg>
  );
}

export function ServiceLockup({ stacked = false, onDark = false }: { stacked?: boolean; onDark?: boolean }) {
  return (
    <span className={s.lockup} data-stacked={stacked || undefined}>
      <ServiceMark onDark={onDark} />
      <span className={s.words}>
        <b>Vibe Code</b>
        <i>Cleanup</i>
      </span>
    </span>
  );
}
