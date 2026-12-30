"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import { Logo } from "@/components/Logo";
import { measureInvoice } from "./invoice-bench";
import { useExhibit } from "./useExhibit";
import { Icon } from "./Icon";
import s from "./monitor.module.css";

const rough =
  "M0 88 8 84 16 91 25 69 34 80 40 60 46 72 55 54 62 62 73 13 79 40 88 31 95 66 108 84 116 70 124 74 136 48 143 52 149 33 157 52 165 44 174 68 180 59 189 64 199 28 206 37 214 5 222 17 229 48 236 40 245 70 254 74 260 57 272 62 287 29 298 47 304 37 310 49 320 55 330 19 344 28 360 77 373 48 386 65 397 43 404 56 416 34 423 44 430 25 442 58 451 37 460 66 467 55 480 77 490 69 500 74";
const steady =
  "M0 89 10 84 22 87 34 79 45 89 62 83 70 85 80 76 100 84 113 78 126 87 140 85 163 90 188 79 211 84 222 79 235 86 250 84 260 81 268 84 278 75 286 78 298 73 306 80 321 85 333 79 345 84 354 80 366 87 378 85 392 77 402 79 413 72 424 74 433 69 441 78 455 84 465 81 477 85 490 78 500 79";
const checks = [
  ["shield", "Access rules", "Review", "Verified"],
  ["tests", "Test suite", "2 failing", "All passing"],
  ["deploy", "Release", "On hold", "Deployed"],
] as const;

function Surface({ ready, progress }: { ready: boolean; progress: number }) {
  const area = useId();
  const line = ready ? steady : rough;
  const releasing = ready && progress > 8;
  return (
    <div className={s.surface} data-ready={ready} aria-hidden="true">
      <div className={s.top}>
        <span>
          <Icon name="branch" />
          {ready ? "main" : "Prototype"}
        </span>
        <span className={s.state} data-busy={releasing}>
          <i />
          {ready ? (releasing ? "Staging" : "Production") : "Preview"}
        </span>
      </div>
      <div className={s.content}>
        <div className={s.metric}>
          <strong>API latency</strong>
          <span>Last 30 min</span>
        </div>
        <div className={s.chart}>
          <div className={s.axis}>
            <span>1 s</span>
            <span>500 ms</span>
            <span>0 ms</span>
          </div>
          <svg viewBox="0 0 500 110" preserveAspectRatio="none">
            <defs>
              <linearGradient id={area} x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".35" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".025" />
              </linearGradient>
            </defs>
            <path className={s.grid} d="M0 1H500M0 55H500M0 109H500M125 0V110M250 0V110M375 0V110" />
            <path d={line + " V110H0Z"} fill={"url(#" + area + ")"} />
            <path
              d={line}
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              fill="none"
            />
            <circle cx="500" cy={ready ? "79" : "74"} r="4" fill="currentColor" />
          </svg>
        </div>
        <div className={s.rows}>
          {checks.map(([icon, title, before, after], index) => {
            const busy = ready && progress > [62, 35, 8][index];
            return (
              <div key={title}>
                <span>
                  <Icon name={icon} size={17} />
                  {title}
                </span>
                <span data-busy={busy}>
                  <i>{!busy && <Icon name={ready ? "check" : "warning"} size={13} />}</i>
                  {ready ? (busy ? ["Checking", "Running", "Queued"][index] : after) : before}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const usd = (cents: number) => "$" + (cents / 100).toFixed(2);

function InvoiceDisplay({ discount }: { discount: number }) {
  const { paid, original, repaired } = measureInvoice(discount);
  return (
    <div className={s.invoice}>
      <header><strong>Balance due</strong><span>$120 order · 10% tax</span></header>
      <div className={s.readings}>
        <span>Original <b>{usd(original - paid)}</b></span>
        <span>Fixed <b>{usd(repaired - paid)}</b></span>
      </div>
      <div className={s.plot} aria-hidden="true">
        <div className={s.axis}><span>$12</span><span>$6</span><span>$0</span></div>
        <svg viewBox="0 0 480 120" preserveAspectRatio="none">
          <path d="M0 120 480 0 M0 120H480" stroke="#b7d7cc" strokeDasharray="4 6" fill="none" opacity=".4"/>
          <path d={`M0 120 L${discount*4} ${120-discount} V120Z`} fill="#ff8a3c" opacity=".09"/>
          <path d={`M0 120 L${discount*4} ${120-discount}`} stroke="currentColor" strokeWidth="3" />
          <path d={`M0 120H${discount*4}`} stroke="#83ffc9" strokeWidth="3"/>
          <g transform={`translate(${discount*4},0)`}>
            <path d="M0 0V120" stroke="#f3ebc3" strokeDasharray="4 3"/>
            <circle cy={120-discount} r="5" fill="currentColor" />
            <circle cy="120" r="5" fill="#83ffc9" />
          </g>
        </svg>
      </div>
      <footer><span>Paid at checkout</span><strong>{usd(paid)}</strong></footer>
    </div>
  );
}

export function Monitor() {
  const [release, setRelease] = useState(false);
  const [discount, setDiscount] = useState(20);
  const [split, setSplit] = useState(48);
  const { ref, visible, motion } = useExhibit<HTMLElement>();
  const id = useId();
  const { original, paid } = measureInvoice(discount);

  useEffect(() => {
    if (!visible || !motion) return;
    let frame = 0;
    const start = performance.now();
    function tick(time: number) {
      const ms = time - start;
      const cycle = ms % 9600;
      if (cycle < 4800) {
        setRelease(false);
        const t = cycle / 4800;
        const sweep = (1 - Math.cos(t * Math.PI)) / 2;
        setDiscount(Math.round(120 * sweep));
      } else {
        setRelease(true);
        const t = (cycle - 4800) / 4800;
        const sweep = (1 - Math.cos(t * Math.PI)) / 2;
        setSplit(Math.round(100 * (1 - sweep)));
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, motion]);

  const reading = release
    ? split === 0 ? "Production" : split === 100 ? "Prototype" : `Prototype on the left, divider at ${split} percent`
    : `$${discount} off. Paid ${usd(paid)}. Original balance ${usd(original-paid)}. Fixed balance $0.`;

  return (
    <figure ref={ref} className={s.monitor} style={{ "--split": split + "%" } as CSSProperties}>
      <div className={s.case}>
        <div className={s.controls}>
          <strong><Logo /> bpulse</strong>
          <i className={s.vents} aria-hidden="true" />
          <b>{release ? "Release" : "Invoice"}</b>
        </div>
        <div className={s.frame}>
          <div className={s.screen} hidden={!release}>
                <Surface ready progress={split} />
                <Surface ready={false} progress={0} />
              </div>
          {release ? (
            <div className={s.divider} aria-hidden="true">
              <span><Icon name="drag" size={20} /></span>
            </div>
          ) : <InvoiceDisplay discount={discount} />}
        </div>
        <div className={s.console}>
          {release ?
            <div className={s.legend}><i/>Prototype<i/>Production</div>
            : <span>Discount <b>${discount}</b></span>
          }
        </div>
      </div>
      <figcaption id={id}>
        {release ? <>Illustrative release. The divider moves from the prototype to production.</> :
          <>Sample shop. The discount moves and the original invoice overcharges until the tax is fixed.</>}
        <span className="bp-sr">{reading}</span>
      </figcaption>
    </figure>
  );
}
