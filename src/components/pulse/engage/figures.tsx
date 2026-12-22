/**
 * Original line drawings for the offer pages. Each one explains the offer it
 * sits beside; none of them stands in for a product or a screen.
 */

/**
 * The First Slice: the whole product is the field of outlines, and the slice
 * is the one column that is solid from top to bottom.
 */
export function SliceFigure() {
  const cols = 7;
  const rows = 4;
  const size = 96;
  const gap = 16;
  const on = 2;
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      cells.push({ r, c });
    }
  }
  const w = cols * size + (cols - 1) * gap;
  const h = rows * size + (rows - 1) * gap;

  return (
    <svg
      className="bpe-fig bpe-fig-slice"
      viewBox={`-2 -2 ${w + 4} ${h + 4}`}
      role="img"
      aria-label="A field of outlined squares with one column filled in, top to bottom: one slice of the product, working."
    >
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c * (size + gap)}
          y={r * (size + gap)}
          width={size}
          height={size}
          className={c === on ? "bpe-fig-solid" : "bpe-fig-out"}
        />
      ))}
    </svg>
  );
}

const flat = (y: number, from: number, to: number) => `M${from} ${y} L${to} ${y}`;

/**
 * The Check ends in one of three verdicts. Three straight lines: one that is
 * whole, one with a gap that is joined, one that is drawn again underneath.
 */
export function VerdictFigure({ labels }: Readonly<{ labels: readonly string[] }>) {
  return (
    <svg
      className="bpe-fig bpe-fig-verdict"
      viewBox="0 0 900 400"
      role="img"
      aria-label={`Three lines, one for each verdict: ${labels.join(", ")}.`}
    >
      {/* keep: the line is whole */}
      <path className="bpe-fig-rest" d={flat(60, 190, 900)} />
      {/* repair: a gap, and the piece that joins it */}
      <path className="bpe-fig-rest" d={flat(200, 190, 470)} />
      <path className="bpe-fig-mark" d={flat(200, 470, 640)} />
      <path className="bpe-fig-rest" d={flat(200, 640, 900)} />
      <rect className="bpe-fig-solid" x="464" y="194" width="12" height="12" />
      <rect className="bpe-fig-solid" x="634" y="194" width="12" height="12" />
      {/* rebuild: the old line is left dashed, a new one is drawn under it */}
      <path className="bpe-fig-rest bpe-fig-dash" d={flat(326, 190, 900)} />
      <path className="bpe-fig-mark" d={flat(354, 190, 900)} />
      <rect className="bpe-fig-solid" x="184" y="348" width="12" height="12" />
      {labels.map((label, index) => (
        <text key={label} className="bpe-fig-label" x="0" y={[70, 210, 350][index]}>
          {label}
        </text>
      ))}
    </svg>
  );
}

/**
 * Second Chair is designed to end: two lines run together, then one of them
 * stops at a square and the other carries on without it.
 */
export function HandFigure() {
  return (
    <svg
      className="bpe-fig bpe-fig-hand"
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
      role="img"
      aria-label="Two lines run side by side. One stops. The other carries on without it."
    >
      <path className="bpe-fig-mark" d="M0 30 L760 30" vectorEffect="non-scaling-stroke" />
      <path className="bpe-fig-rest" d="M0 90 L1200 90" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * The Read is a written page: lines of a reply, with the one sentence that
 * matters marked. A drawing of a document, not a picture of an interface.
 */
export function ReadFigure() {
  const lines = [150, 190, 120, 0, 200, 170, 90];
  return (
    <svg className="bpe-fig bpe-fig-read" viewBox="0 0 220 132" aria-hidden="true">
      {lines.map((width, index) =>
        width === 0 ? null : (
          <rect
            key={index}
            x="0"
            y={index * 20}
            width={width}
            height="8"
            rx="4"
            className={index === 4 ? "bpe-fig-hot" : "bpe-fig-bar"}
          />
        ),
      )}
    </svg>
  );
}
