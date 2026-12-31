import type { Notes } from "@/content/guide-notes";
import s from "./guides.module.css";

export type Edition = Pick<Notes, "volume" | "cover">;

const palette: Record<string, [string, string, string, string]> = {
  "01": ["#3448ef", "#fff", "#baf5d7", "#ff7559"],
  "02": ["#ff805e", "#171923", "#fff4d8", "#3448ef"],
  "03": ["#acf0d0", "#171923", "#3448ef", "#ff7559"],
  "04": ["#ffda80", "#171923", "#ff7652", "#3448ef"],
  "05": ["#c7ccff", "#171923", "#3448ef", "#fff4df"],
  "06": ["#21263c", "#fff", "#ffe79f", "#ff7455"],
  "07": ["#ffbfb9", "#171923", "#3448ef", "#fff3d4"],
  "08": ["#22755a", "#fff", "#c2ffdc", "#ffc36f"],
  "09": ["#90cef8", "#171923", "#fff", "#3448ef"],
  "10": ["#ff6654", "#171923", "#ffecbc", "#3448ef"],
};

function Mark({
  volume,
  ink,
  a,
  b,
}: {
  volume: string;
  ink: string;
  a: string;
  b: string;
}) {
  const repeat = (count: number, fn: (i: number) => React.ReactNode) =>
    Array.from({ length: count }, (_, i) => fn(i));
  switch (volume) {
    case "01":
      return (
        <>
          <path fill={a} d="M-4 314a120 120 0 0 1 240 0Z" />
          <path fill="#192069" d="M40 314a76 76 0 0 1 152 0Z" />
          <circle fill={b} cx="116" cy="303" r="40" />
          <path
            fill={ink}
            d="M222 132Q225 177 267 178Q225 182 222 224Q218 182 177 178Q218 175 222 132Z"
          />
          <path d="M0 328H280V396H0Z" fill="#192069" />
          {repeat(5, (i) => (
            <path key={i} fill={a} d={`M${-18 + i * 68} 328h28l-54 78h-28z`} />
          ))}
        </>
      );
    case "02":
      return (
        <>
          <circle cx="205" cy="200" r="47" fill={a} />
          {repeat(5, (i) => (
            <path
              key={i}
              fill={i % 2 ? b : ink}
              d={`M${i * 57} ${300 - i * 25}h57v210h-57z`}
            />
          ))}
        </>
      );
    case "03":
      return (
        <>
          {repeat(36, (i) => (
            <circle
              key={i}
              cx={33 + (i % 6) * 44}
              cy={168 + Math.floor(i / 6) * 41}
              r="15"
              fill={i === 10 ? b : i % 7 === 0 ? a : ink}
            />
          ))}
          <circle
            cx="164"
            cy="250"
            r="80"
            fill="none"
            stroke={a}
            strokeWidth="11"
          />
          <path d="M215 309l56 65" stroke={a} strokeWidth="18" />
        </>
      );
    case "04":
      return repeat(9, (i) => (
        <g key={i} transform={`translate(0 ${i * 27})`}>
          <rect x="0" y="155" width={235 - 23 * i} height="19" fill={b} />
          <rect x={242 - i * 23} y="155" width="244" height="19" fill={ink} />
        </g>
      ));
    case "05":
      return (
        <>
          <circle fill={b} cx="78" cy="262" r="98" />
          <circle fill={a} cx="205" cy="262" r="98" />
          <path
            d="M141.5 187.4a98 98 0 0 1 0 149.2 98 98 0 0 1 0-149.2"
            fill={ink}
          />
          <path stroke={b} strokeWidth="8" d="M141 210v53l26 19" />
        </>
      );
    case "06":
      return repeat(4, (i) => (
        <circle
          key={i}
          cx={42 + 65 * i}
          cy={264}
          r="87"
          fill={i === 0 ? a : "none"}
          stroke={i === 3 ? b : ink}
          strokeWidth="6"
        />
      ));
    case "07":
      return (
        <>
          {repeat(16, (i) => (
            <rect
              key={i}
              width="45"
              height="220"
              rx="23"
              transform={`translate(143 265) rotate(${i * 11.25}) translate(-22 -110)`}
              fill={a}
            />
          ))}
          <circle cx="143" cy="265" r="53" fill={b} />
          <circle cx="157" cy="249" r="20" fill={ink} />
        </>
      );
    case "08":
      return repeat(8, (i) => (
        <path
          key={i}
          d={`M${i * 17} 395V${165 + i * 16}H${280 - i * 17}V395`}
          fill="none"
          stroke={i % 2 ? a : b}
          strokeWidth="9"
        />
      ));
    case "09":
      return (
        <>
          <path fill={b} d="M0 154h140v236H0z" />
          <circle cx="140" cy="272" r="104" fill={a} />
          <path fill={ink} d="M140 168a104 104 0 0 1 0 208Z" />
        </>
      );
    default:
      return (
        <>
          <circle cx="128" cy="290" r="132" fill={a} />
          <path d="M128 158a132 132 0 0 1 132 132H128Z" fill={b} />
          <circle cx="128" cy="290" r="21" fill={ink} />
          <path d="M128 290l-57-37m57 37 57-62" stroke={ink} strokeWidth="10" />
        </>
      );
  }
}

export function Cover({ volume, cover }: Edition) {
  const [paper, ink, a, b] = palette[volume];
  return (
    <span className={s.cover} aria-hidden="true">
      <svg
        viewBox="0 0 280 382"
        width="280"
        height="382"
        fill={ink}
        focusable="false"
      >
        <rect width="280" height="382" fill={paper} />
        <text x="27" y="36" fontWeight="700" fontSize="19" letterSpacing="-1.1">
          bpulse
        </text>
        <text
          x="255"
          y="35"
          fontSize="12"
          textAnchor="end"
          fontFamily="var(--mono)"
        >
          Nº {volume}
        </text>
        <path d="M28 51h227" stroke={ink} opacity=".55" />
        {cover.map((line, i) => (
          <text
            key={line}
            x="25"
            y={92 + i * 36}
            fontSize="36"
            fontWeight="620"
            letterSpacing="-1.95"
          >
            {line}
          </text>
        ))}
        <Mark volume={volume} ink={ink} a={a} b={b} />
      </svg>
    </span>
  );
}
