import type { CSSProperties } from "react";
import { ClipdeskArt, ProductMark } from "../products/identity";
import s from "./art.module.css";

const rings = Array.from({ length: 19 }, (_, i) => i);
const order = (i: number) => ({ "--n": i }) as CSSProperties;

function Relay() {
  return (
    <g transform="rotate(-30 360 210)">
      {rings.map((i) => {
        const r = 82 + i * 15;
        return (
          <g key={i} className={s.lane} style={order(i)}>
            <path d={`M-150 ${177 - r} H363 a${r} ${r} 0 0 1 0 ${2 * r}H-150`} />
            <path d={`M870 ${243 + r} H357 a${r} ${r} 0 0 1 0 ${-2 * r}H870`} />
          </g>
        );
      })}
    </g>
  );
}

function Kept() {
  return (
    <g transform="translate(360 210) skewY(-10)">
      {rings.map((i) => (
        <rect
          key={i}
          className={s.page}
          style={order(i)}
          x="-207"
          y={-146 + i * 16}
          width="414"
          height="112"
          rx="18"
        />
      ))}
    </g>
  );
}

function Perkly() {
  return (
    <g transform="translate(360 210)">
      {rings.map((i) => (
        <circle key={i} className={s.orbit} style={order(i)} cx={i * 4} cy={-i * 4} r={143 + i * 13} />
      ))}
      <g className={s.satellite}>
        <circle cx="210" cy="0" r="13" fill="var(--coral)" stroke="none" />
      </g>
    </g>
  );
}

export function ProductArt({ slug }: { slug: string }) {
  return (
    <div className={s.art} data-symbol={slug} aria-hidden="true">
      {slug === "clipdesk" ? (
        <ClipdeskArt />
      ) : (
        <>
          <svg
            className={s.lines}
            viewBox="0 0 720 420"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            {slug === "relay" ? <Relay /> : slug === "kept" ? <Kept /> : <Perkly />}
          </svg>
          <ProductMark slug={slug} className={s.symbol} />
        </>
      )}
    </div>
  );
}
