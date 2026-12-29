"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Icon } from "./Icon";
import s from "./monitor.module.css";

// Two fixed example series on the same scale. The range control clips the
// entire interface at once, keeping the axes, labels and test rows aligned.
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

export function Monitor() {
  const [split, setSplit] = useState(48);
  const [playback, setPlayback] = useState<"idle" | "playing" | "paused">("idle");
  const playing = playback === "playing";
  const elapsed = useRef(0);
  const frame = useRef<number>(0);
  const id = useId();

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function stop() {
    cancelAnimationFrame(frame.current);
    setPlayback("idle");
  }
  function play() {
    if (playing) {
      cancelAnimationFrame(frame.current);
      setPlayback("paused");
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stop();
      setSplit(split === 0 ? 100 : 0);
      return;
    }
    const start = performance.now() - (playback === "paused" ? elapsed.current : 0);
    setPlayback("playing");
    const tick = (time: number) => {
      elapsed.current = time - start;
      const t = Math.min(1, Math.max(0, (elapsed.current - 450) / 2400));
      setSplit(Math.round(50 + 50 * Math.cos(Math.PI * t)));
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else setPlayback("idle");
    };
    frame.current = requestAnimationFrame(tick);
  }

  return (
    <figure className={s.monitor} style={{ "--split": split + "%" } as CSSProperties}>
      <div className={s.frame}>
        <div className={s.screen}>
          <Surface ready progress={playback === "idle" ? 0 : split} />
          <Surface ready={false} progress={0} />
        </div>
        <div className={s.divider} aria-hidden="true">
          <span>
            <Icon name="drag" size={23} />
          </span>
        </div>
        <input
          data-cleanup-js=""
          type="range"
          min="0"
          max="100"
          value={split}
          aria-label="Compare prototype and production"
          aria-describedby={id}
          aria-valuetext={
            split === 0
              ? "Production"
              : split === 100
                ? "Prototype"
                : `Prototype on the left, divider at ${split} percent`
          }
          onPointerDown={stop}
          onChange={(e) => {
            stop();
            setSplit(Number(e.target.value));
          }}
        />
      </div>
      <figcaption>
        <button data-cleanup-js="" type="button" onClick={play}>
          <Icon name={playing ? "pause" : "play"} size={15} />
          {playing
            ? "Pause"
            : playback === "paused"
              ? "Resume"
              : split === 0
                ? "Replay"
                : "Play transition"}
        </button>
        <span>
          Illustrative build{" "}
          <span data-cleanup-js="">
            <b>·</b> Drag to compare
          </span>
        </span>
        <span className="bp-sr" id={id}>
          Move left to see production. The example starts with uneven latency, two failing tests and a
          release on hold. After repair, latency stabilises, access is verified and tests pass.
        </span>
      </figcaption>
    </figure>
  );
}
