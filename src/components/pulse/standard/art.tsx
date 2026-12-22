/**
 * The drawings on the path. Each gate is an arch the candidate walks through,
 * and what stands inside it is the thing that gate tests. One language for
 * all of them: flat fields, round ends, a four-unit line, and the same four
 * roles of colour (`p` the main form, `s` its counterpart, `k` graphite,
 * `hot` the one coral mark). The stylesheet swaps the roles when a gate is
 * selected, so the drawing reads on mist and on blue.
 */

const ARCH = "M0 240V96a96 96 0 0 1 192 0v144z";

function Arch({ children }: { children: React.ReactNode }) {
  return (
    <svg className="bpg-art" viewBox="0 0 192 240" aria-hidden="true" focusable="false">
      <path className="bpg-a-ground" d={ARCH} />
      {children}
    </svg>
  );
}

/** Gate 0: someone else's broken repository, and the written report on it. */
function Diagnostic() {
  return (
    <Arch>
      <g className="bpg-a-k">
        <path d="M28 62h50L64 94l18 18-16 36H28z" />
        <path className="bpg-a-move" data-move="split" d="M90 62h28v86H78l16-36-18-18z" />
      </g>
      <g className="bpg-a-move" data-move="sheet">
        <rect className="bpg-a-p" x="92" y="120" width="74" height="94" rx="10" />
        <g className="bpg-a-line bpg-a-line-s">
          <path d="M107 141h44" />
          <path d="M107 175h44" />
          <path d="M107 192h24" />
        </g>
        <path className="bpg-a-line bpg-a-line-hot" d="M107 158h30" />
      </g>
    </Arch>
  );
}

/** Gate 1: two seniors across a table, and the same rubric under every one. */
function Interview() {
  return (
    <Arch>
      <defs>
        <clipPath id="bpg-clip-talk">
          <circle cx="70" cy="112" r="40" />
        </clipPath>
      </defs>
      <circle className="bpg-a-p bpg-a-move" data-move="right" cx="70" cy="112" r="40" />
      <circle className="bpg-a-s bpg-a-move" data-move="left" cx="122" cy="112" r="40" />
      <circle className="bpg-a-hot" cx="122" cy="112" r="40" clipPath="url(#bpg-clip-talk)" />
      <path className="bpg-a-line bpg-a-line-k" d="M30 168h132" />
      <g className="bpg-a-k">
        <circle cx="36" cy="190" r="5" />
        <circle cx="36" cy="210" r="5" />
      </g>
      <g className="bpg-a-line bpg-a-line-k">
        <path d="M54 190h102" />
        <path d="M54 210h102" />
      </g>
    </Arch>
  );
}

/** Gate 2: one real slice of the whole job, and the coin we pay for it. */
function Sample() {
  return (
    <Arch>
      <path className="bpg-a-p" d="M90 138V82a56 56 0 1 0 56 56z" />
      <path className="bpg-a-hot bpg-a-move" data-move="slice" d="M100 128V72a56 56 0 0 1 56 56z" />
      <circle className="bpg-a-k" cx="150" cy="200" r="17" />
      <circle className="bpg-a-s" cx="150" cy="200" r="6" />
    </Arch>
  );
}

/** Gate 3: two reviewers who cannot see each other, and one agreement. */
function Peers() {
  return (
    <Arch>
      <path className="bpg-a-p bpg-a-move" data-move="right" d="M80 82a50 50 0 0 0 0 100z" />
      <path className="bpg-a-s bpg-a-move" data-move="left" d="M112 82a50 50 0 0 1 0 100z" />
      <rect className="bpg-a-k" x="92" y="58" width="8" height="156" rx="4" />
      <g className="bpg-a-line bpg-a-line-hot bpg-a-line-heavy">
        <path className="bpg-a-move" data-move="right" d="M42 133l11 11 17-24" />
        <path className="bpg-a-move" data-move="left" d="M122 133l11 11 17-24" />
      </g>
    </Arch>
  );
}

/** Gate 4: ninety days in three stretches, the newcomer beside a senior. */
function Ninety() {
  return (
    <Arch>
      <path className="bpg-a-span" d="M36 150a60 60 0 0 1 120 0" pathLength="100" />
      <path className="bpg-a-line bpg-a-line-k" d="M30 196h132" />
      <circle className="bpg-a-k" cx="86" cy="158" r="36" />
      <circle className="bpg-a-hot bpg-a-move" data-move="near" cx="134" cy="176" r="18" />
    </Arch>
  );
}

/**
 * The quarterly review. Not an arch: a ring the path runs into and keeps
 * running round, with the bar drawn across the middle of it.
 */
export function LoopArt() {
  return (
    <svg className="bpg-art bpg-loop" viewBox="0 0 192 192" aria-hidden="true" focusable="false">
      <circle className="bpg-l-ring" cx="96" cy="96" r="95" />
      <circle className="bpg-a-ground" cx="96" cy="96" r="70" />
      <path className="bpg-a-line bpg-a-line-k" d="M50 108h92" />
      <circle className="bpg-a-p" cx="84" cy="80" r="20" />
      <circle className="bpg-a-s" cx="122" cy="130" r="12" />
      <g className="bpg-l-quarters">
        <circle cx="96" cy="1" r="5" />
        <circle cx="191" cy="96" r="5" />
        <circle cx="1" cy="96" r="5" />
      </g>
      <g className="bpg-l-orbit">
        <circle cx="96" cy="191" r="8" />
      </g>
    </svg>
  );
}

const arts = [Diagnostic, Interview, Sample, Peers, Ninety];

export function GateArt({ index }: { index: number }) {
  const Art = arts[index];
  return Art ? <Art /> : null;
}
