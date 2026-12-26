import type { CSSProperties } from "react";
import s from "./review.module.css";

/**
 * The hero's subject: an engineer's review landing on a product. The product
 * is an invented clinic booking tool, drawn in HTML, with no real people or
 * data in it. The three comments are the "what we would look at first" points
 * of the studio's published sample read, each pinned to what it is about.
 * On wide screens each comment sits beside the product and a leader line
 * runs to the element it is about, so nothing covers the screen.
 * The sequence plays once in CSS; without motion everything is simply there.
 */

const rows = [
  ["09:00", "AK", "First consultation", "Confirmed"],
  ["09:30", "RM", "Follow-up", "Confirmed"],
  ["10:15", "SH", "Blood test", "Waiting"],
  ["11:00", "TN", "Physiotherapy", "Confirmed"],
  ["11:45", "ZA", "Follow-up", "Cancelled"],
  ["12:30", "MF", "Vaccination", "Waiting"],
  ["14:00", "HB", "First consultation", "Confirmed"],
] as const;
const week = [
  ["Mon", 52],
  ["Tue", 74],
  ["Wed", 61],
  ["Thu", 88],
  ["Fri", 67],
] as const;
const nav = [
  ["Appointments", "M4 6h12v10H4zM4 9h12M7 4v3M13 4v3"],
  ["Patients", "M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c0-3 3-5 6-5s6 2 6 5"],
  ["Services", "M4 5h12M4 10h12M4 15h8"],
  ["Settings", "M4 7h7M15 7h1M4 13h1M9 13h7M13 5v4M7 11v4"],
] as const;
const where = ["On the staging tag", "On the sign-in settings", "On the releases panel"];
const at = (ms: number) => ({ "--at": `${ms}ms` }) as CSSProperties;

export function Review({ notes }: { notes: readonly string[] }) {
  return (
    <div className={s.stage}>
      <div className={s.fit}>
      <div className={s.frame}>
        <div className={s.screen} aria-hidden="true">
          <div className={s.chrome}>
            <i />
            <i />
            <i />
            <span>app.yourproduct.com</span>
          </div>
          <div className={s.app}>
            <aside className={s.side}>
              <p className={s.brand}>
                <b />
                Clinic desk
              </p>
              {nav.map(([name, icon], index) => (
                <p key={name} className={s.navItem} data-on={index === 0 ? "" : undefined}>
                  <svg viewBox="0 0 20 20">
                    <path d={icon} />
                  </svg>
                  {name}
                </p>
              ))}
              <div className={s.release} data-pin="left" style={at(2100)}>
                <b>Releases</b>
                <p>
                  <span>staging</span>
                  <span>today</span>
                </p>
                <p>
                  <span>production</span>
                  <span>never</span>
                </p>
              </div>
            </aside>
            <div className={s.main}>
              <div className={s.top}>
                <b>Appointments</b>
                <span className={s.env} data-pin="top" style={at(900)}>
                  staging
                </span>
                <span className={s.search}>Search patients</span>
                <i>DR</i>
              </div>
              <div className={s.cols}>
                <div className={s.table}>
                  <p className={s.th}>
                    <span>Time</span>
                    <span>Patient</span>
                    <span>Service</span>
                    <span>Status</span>
                  </p>
                  {rows.map(([time, who, service, status]) => (
                    <p key={time}>
                      <span>{time}</span>
                      <span>
                        <i>{who}</i>
                      </span>
                      <span>{service}</span>
                      <span>
                        <em data-status={status}>{status}</em>
                      </span>
                    </p>
                  ))}
                </div>
                <div className={s.right}>
                  <div className={s.panel}>
                    <b>This week</b>
                    <div className={s.chart}>
                      {week.map(([day, value]) => (
                        <span key={day}>
                          <i style={{ height: `${value}%` }} />
                          <u>{day}</u>
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className={s.panel} data-pin="right" style={at(1500)}>
                    <b>Sign-in settings</b>
                    <p>
                      <span>Email and password</span>
                      <span>On</span>
                    </p>
                    <p>
                      <span>Single sign-on</span>
                      <span>Not set up</span>
                    </p>
                    <p>
                      <span>Setup notes</span>
                      <span>None</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {(["top", "right", "left"] as const).map((to, index) => (
          <i key={to} className={s.lead} data-to={to} style={at(900 + index * 600)} aria-hidden="true" />
        ))}
      </div>

      <ul className={s.notes} aria-label="What an engineer would look at first, from a read we have published">
        {notes.map((note, index) => (
          <li key={note} data-to={(["top", "right", "left"] as const)[index]} style={at(900 + index * 600)}>
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <rect width="28" height="28" rx="14" fill="#3545EE" />
              <path d="M10 7v14M10 13.5c6-3.5 9 .5 9 3.5s-5 5.5-9 2" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <p>
              <span>
                <b>Senior engineer</b> · bpulse
              </span>
              <em>{where[index]}</em>
              {note}
            </p>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}
