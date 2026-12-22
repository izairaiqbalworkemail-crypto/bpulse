/**
 * Two small marks for beliefs whose proof is a page and not a product.
 * Same 48 grid, same 2px stroke, round joins; one solid shape each.
 */

/** A handover: what was held on one side now sits on the other. */
export function HandoverMark() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="17" cy="24" r="11" stroke="currentColor" strokeWidth="2" />
      <circle cx="31" cy="24" r="11" fill="currentColor" />
      <path d="M12 24h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** A process: steps taken in order, the last one live. */
export function ProcessMark() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M8 36h10V26h10V16h6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="38" cy="14" r="6" fill="currentColor" />
    </svg>
  );
}
