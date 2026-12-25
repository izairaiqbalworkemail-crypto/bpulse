"use client";

import { useEffect, useId, useState } from "react";
import c from "./c4.module.css";

const LAHORE_OFFSET_MIN = 300;
/** Daytime on either clock, for the picture only. Not office hours. */
const DAY_START = 8;
const DAY_END = 20;

type Reading = {
  /** Minutes since midnight where the visitor is. */
  local: number;
  /** Minutes Lahore is ahead of the visitor. Negative when behind. */
  ahead: number;
  place: string | null;
};

function read(): Reading {
  const date = new Date();
  let place: string | null = null;
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    place = zone && zone.includes("/") ? (zone.split("/").pop() ?? "").replace(/_/g, " ") : null;
  } catch {
    place = null;
  }
  return {
    local: date.getHours() * 60 + date.getMinutes(),
    ahead: LAHORE_OFFSET_MIN + date.getTimezoneOffset(),
    place,
  };
}

const wrap = (minutes: number) => ((minutes % 1440) + 1440) % 1440;

function clock(minutes: number) {
  const value = wrap(Math.round(minutes));
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

function gap(minutes: number) {
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const rest = abs % 60;
  if (rest === 0) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  return hours === 0 ? `${rest} minutes` : `${hours} h ${rest} min`;
}

/** Where the two daytimes coincide, in the visitor's hours. */
function shared(ahead: number): [number, number][] {
  const start = DAY_START - ahead / 60;
  const spans: [number, number][] = [];
  for (const shift of [-24, 0, 24]) {
    const from = Math.max(DAY_START, start + shift);
    const to = Math.min(DAY_END, start + shift + (DAY_END - DAY_START));
    if (to - from > 0.01) spans.push([from, to]);
  }
  return spans;
}

/** An arc on a 24-hour ring, midnight at the top. */
function Arc({ r, from, to, className }: { r: number; from: number; to: number; className: string }) {
  const length = to - from;
  return (
    <circle
      className={className}
      cx="200"
      cy="200"
      r={r}
      pathLength={24}
      strokeDasharray={`${length} ${24 - length}`}
      transform={`rotate(${from * 15 - 90} 200 200)`}
    />
  );
}

/**
 * Lahore time beside the visitor's own, on one 24-hour dial. Everything is
 * read from the visitor's clock. Before the browser answers, and without
 * scripts, it shows the published offset and note, which are always true.
 */
export function Clock({ offset, note }: Readonly<{ offset: string; note: string }>) {
  const [now, setNow] = useState<Reading | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const sliderId = useId();

  useEffect(() => {
    const tick = () => setNow(read());
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  const ahead = now?.ahead ?? 0;
  const same = now !== null && ahead === 0;
  const local = picked ?? now?.local ?? 0;
  const lahoreDayStart = DAY_START - ahead / 60;
  const spans = now ? shared(ahead) : [];
  const hand = (local / 1440) * 360;

  return (
    <div className={c.clock} data-live={now ? "" : undefined}>
      <div className={c.clockSay}>
        <p className={c.clockLine} aria-live="polite">
          {!now
            ? `Lahore time, ${offset}.`
            : same
              ? "You are on Lahore time."
              : `Lahore is ${gap(ahead)} ${ahead > 0 ? "ahead of" : "behind"} you.`}
        </p>

        <dl className={c.times}>
          <div data-who="lahore">
            <dt>Lahore</dt>
            <dd>{now ? clock(local + ahead) : offset}</dd>
          </div>
          <div data-who="you">
            <dt>You{now?.place ? ` · ${now.place}` : ""}</dt>
            <dd>{now ? clock(local) : "--:--"}</dd>
          </div>
        </dl>

        {now ? (
          <>
            <div className={c.pick}>
              <label htmlFor={sliderId}>
                {picked === null ? "Now. Drag to try another time." : "A time you picked."}
              </label>
              <input
                id={sliderId}
                type="range"
                min={0}
                max={1410}
                step={30}
                value={Math.round(local / 30) * 30}
                onChange={(event) => setPicked(Number(event.target.value))}
                aria-valuetext={`${clock(local)} for you, ${clock(local + ahead)} in Lahore`}
              />
              {picked !== null ? (
                <button type="button" onClick={() => setPicked(null)}>
                  Back to now
                </button>
              ) : null}
            </div>
            <p className={c.overlap}>
              <i aria-hidden="true" />
              {spans.length
                ? `Daytime in both places: ${spans
                    .map(([from, to]) => `${clock(from * 60)} to ${clock(to * 60)}`)
                    .join(" and ")} your time.`
                : "No shared daytime on these two clocks."}
            </p>
          </>
        ) : (
          <p className={c.overlap}>{note.charAt(0).toUpperCase() + note.slice(1)}.</p>
        )}
      </div>

      <figure className={c.dial}>
        <svg viewBox="0 0 400 400" role="img" aria-label="A 24-hour dial with Lahore daytime and your daytime">
          <circle className={c.track} cx="200" cy="200" r="168" />
          <circle className={c.track} cx="200" cy="200" r="128" />
          <Arc r={168} from={DAY_START} to={DAY_END} className={c.arcYou} />
          <Arc
            r={128}
            from={now ? lahoreDayStart : DAY_START}
            to={(now ? lahoreDayStart : DAY_START) + (DAY_END - DAY_START)}
            className={c.arcLahore}
          />
          {spans.map(([from, to]) => (
            <Arc key={from} r={148} from={from} to={to} className={c.arcBoth} />
          ))}
          {Array.from({ length: 24 }, (_, hour) => (
            <line
              key={hour}
              className={hour % 6 === 0 ? c.tickMajor : c.tick}
              x1="200"
              y1="4"
              x2="200"
              y2={hour % 6 === 0 ? 14 : 10}
              transform={`rotate(${hour * 15} 200 200)`}
            />
          ))}
          {now ? (
            <g className={c.hand} style={{ transform: `rotate(${hand}deg)` }}>
              <line x1="200" y1="200" x2="200" y2="30" />
              <circle cx="200" cy="32" r="9" />
            </g>
          ) : null}
          {[
            ["00", 200, 106],
            ["06", 299, 205],
            ["12", 200, 304],
            ["18", 101, 205],
          ].map(([label, x, y]) => (
            <text key={label} className={c.hour} x={x} y={y} textAnchor="middle">
              {label}
            </text>
          ))}
          <circle className={c.hub} cx="200" cy="200" r="70" />
          <text className={c.hubTime} x="200" y="204" textAnchor="middle">
            {now ? clock(local + ahead) : offset}
          </text>
          <text className={c.hubPlace} x="200" y="232" textAnchor="middle">
            Lahore
          </text>
        </svg>
        <figcaption className={c.legend}>
          <span data-k="you">You</span>
          <span data-k="lahore">Lahore</span>
          <span data-k="both">Both</span>
          <small>Rings show 08:00 to 20:00 on each clock, not office hours.</small>
        </figcaption>
      </figure>
    </div>
  );
}
