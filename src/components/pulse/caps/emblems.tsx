/**
 * Original drawings for the capability and product pages. Each one is a
 * diagram of an idea, not a picture of an interface: no screen, no chart, no
 * figure that could be read as a result.
 */

/**
 * Relay. Enquiries come in from several places and are carried along one line,
 * station to station. Drawn solid: it is in use.
 */
export function RelayEmblem() {
  const stations = [196, 286, 376, 466];
  return (
    <svg viewBox="0 0 560 320" className="bpc-emblem" aria-hidden="true" focusable="false">
      {[70, 160, 250].map((y) => (
        <path
          key={y}
          d={`M36 ${y} C 96 ${y}, 96 160, 150 160`}
          className="bpc-em-line"
        />
      ))}
      {[70, 160, 250].map((y) => (
        <circle key={y} cx="36" cy={y} r="6" className="bpc-em-fill" />
      ))}
      <path d="M150 160 H524" className="bpc-em-bold" />
      {stations.map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy="160"
          r={i === 1 ? 17 : 11}
          className={i === 1 ? "bpc-em-hot" : "bpc-em-node"}
        />
      ))}
      <circle cx="286" cy="160" r="30" className="bpc-em-line bpc-em-halo" />
      <circle cx="524" cy="160" r="15" className="bpc-em-ring" />
      <path d="M150 160 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0" className="bpc-em-fill" />
    </svg>
  );
}

/**
 * Clipdesk. Finished work cut into pieces and laid out to be published. Drawn
 * mostly in outline, with one piece filled: it is still being built.
 */
export function ClipdeskEmblem() {
  const frames = [
    { x: 60, y: 62, w: 150, h: 196, on: false },
    { x: 148, y: 46, w: 150, h: 196, on: false },
    { x: 236, y: 78, w: 150, h: 196, on: true },
  ];
  return (
    <svg viewBox="0 0 560 320" className="bpc-emblem" aria-hidden="true" focusable="false">
      {frames.map((frame) => (
        <rect
          key={frame.x}
          x={frame.x}
          y={frame.y}
          width={frame.w}
          height={frame.h}
          rx="16"
          className={frame.on ? "bpc-em-card" : "bpc-em-dash"}
        />
      ))}
      <path d="M260 122 H362 M260 150 H340 M260 178 H352" className="bpc-em-rule" />
      <rect x="260" y="212" width="58" height="38" rx="8" className="bpc-em-hot" />
      <path d="M410 176 H506 M474 144 l32 32 -32 32" className="bpc-em-bold" />
      <rect x="410" y="80" width="96" height="40" rx="12" className="bpc-em-dash" />
      <rect x="410" y="232" width="96" height="40" rx="12" className="bpc-em-dash" />
    </svg>
  );
}

/** What lands: a block set into a bracket. */
export function GlyphDeliver() {
  return (
    <svg viewBox="0 0 48 48" className="bpc-glyph" aria-hidden="true" focusable="false">
      <path d="M10 14v24h28V14" />
      <rect x="17" y="8" width="14" height="14" rx="3" className="is-fill" />
      <path d="M17 30h14" />
    </svg>
  );
}

/** A boundary: an edge drawn around the work, with one side left out. */
export function GlyphBoundary() {
  return (
    <svg viewBox="0 0 48 48" className="bpc-glyph" aria-hidden="true" focusable="false">
      <path d="M10 10h28v28H10z" strokeDasharray="4 5" />
      <rect x="18" y="18" width="12" height="12" rx="3" className="is-fill" />
    </svg>
  );
}

/** Acceptance: the test passes. */
export function GlyphAccept() {
  return (
    <svg viewBox="0 0 48 48" className="bpc-glyph" aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="15" />
      <path d="M17 24.5l5 5 9.5-10.5" className="is-hot" />
    </svg>
  );
}
