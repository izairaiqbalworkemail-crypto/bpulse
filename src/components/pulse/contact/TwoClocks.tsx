"use client";

import { useEffect, useState } from "react";

const LAHORE_ZONE = "Asia/Karachi";
const LAHORE_OFFSET_MIN = 300;

type Reading = {
  lahore: { h: number; m: number };
  you: { h: number; m: number };
  place: string | null;
  /** Minutes Lahore is ahead of the visitor. Negative when behind. */
  ahead: number;
};

function read(): Reading {
  const date = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: LAHORE_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .split(":");
  let place: string | null = null;
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    place = zone && zone.includes("/") ? (zone.split("/").pop() ?? "").replace(/_/g, " ") : null;
  } catch {
    place = null;
  }
  return {
    lahore: { h: Number(parts[0]) % 24, m: Number(parts[1]) },
    you: { h: date.getHours(), m: date.getMinutes() },
    place,
    ahead: LAHORE_OFFSET_MIN + date.getTimezoneOffset(),
  };
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function gap(minutes: number) {
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const rest = abs % 60;
  const text =
    rest === 0
      ? `${hours} ${hours === 1 ? "hour" : "hours"}`
      : hours === 0
        ? `${rest} minutes`
        : `${hours} h ${rest} min`;
  return text;
}

/** One dial. Twelve marks, two hands, nothing else. */
function Dial({ h, m, tone }: { h: number; m: number; tone: "studio" | "you" }) {
  const hour = ((h % 12) + m / 60) * 30;
  const minute = m * 6;
  return (
    <svg className={`bpk-dial bpk-dial-${tone}`} viewBox="0 0 64 64" aria-hidden="true">
      <circle className="bpk-dial-face" cx="32" cy="32" r="30" />
      {Array.from({ length: 12 }, (_, index) => (
        <line
          key={index}
          className={index % 3 === 0 ? "bpk-dial-mark is-major" : "bpk-dial-mark"}
          x1="32"
          y1="6"
          x2="32"
          y2={index % 3 === 0 ? 11 : 8.5}
          transform={`rotate(${index * 30} 32 32)`}
        />
      ))}
      <line className="bpk-dial-hour" x1="32" y1="32" x2="32" y2="17" transform={`rotate(${hour} 32 32)`} />
      <line className="bpk-dial-min" x1="32" y1="32" x2="32" y2="10" transform={`rotate(${minute} 32 32)`} />
      <circle className="bpk-dial-pin" cx="32" cy="32" r="2.5" />
    </svg>
  );
}

/**
 * The time in Lahore beside the time where the visitor is, both read from
 * the visitor's own clock. Before the browser has answered, and without
 * scripts, it reads as the offset and the published note, which are
 * always true.
 */
export function TwoClocks({ offset, note }: Readonly<{ offset: string; note: string }>) {
  const [now, setNow] = useState<Reading | null>(null);

  useEffect(() => {
    const tick = () => setNow(read());
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  if (!now) {
    return (
      <p className="bpk-clocks-fallback">
        {offset}, {note}.
      </p>
    );
  }

  const same = now.ahead === 0;
  return (
    <div className="bpk-clocks">
      <div className="bpk-clock">
        <Dial h={now.lahore.h} m={now.lahore.m} tone="studio" />
        <p>
          <span className="bpk-clock-time">
            {pad(now.lahore.h)}:{pad(now.lahore.m)}
          </span>
          <span className="bpk-clock-place">Lahore · {offset}</span>
        </p>
      </div>
      {same ? null : (
        <div className="bpk-clock">
          <Dial h={now.you.h} m={now.you.m} tone="you" />
          <p>
            <span className="bpk-clock-time">
              {pad(now.you.h)}:{pad(now.you.m)}
            </span>
            <span className="bpk-clock-place">You{now.place ? ` · ${now.place}` : ""}</span>
          </p>
        </div>
      )}
      <p className="bpk-clocks-gap">
        {same
          ? "You are on Lahore time."
          : `Lahore is ${gap(now.ahead)} ${now.ahead > 0 ? "ahead of" : "behind"} you.`}
      </p>
    </div>
  );
}
