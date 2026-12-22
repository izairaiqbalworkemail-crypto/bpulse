/**
 * Original drawings for the studio pages. Flat, geometric, on the palette.
 * Each is a diagram of a published fact, never a picture of an interface.
 */

const HOUR = 36;
const x = (offset: number) => 34 + (offset + 8) * HOUR;

/**
 * Lahore against the clocks of the places the studio takes work from. The
 * offsets are the ones stated on the page: UTC+5, nine to thirteen hours
 * ahead of US time, four to five ahead of Europe.
 */
export function TimeBand() {
  const hours = Array.from({ length: 14 }, (_, i) => i - 8);
  const lahore = x(5);
  const us = (x(-8) + x(-4)) / 2;
  const eu = (x(0) + x(1)) / 2;
  return (
    <div className="bps-band">
      <svg
        viewBox="0 0 536 150"
        role="img"
        aria-label="Lahore is at UTC+5: nine to thirteen hours ahead of US time and four to five hours ahead of Europe."
      >
        <path d={`M${lahore} 128 C ${lahore} 20, ${us} 20, ${us} 116`} className="bps-band-arc" />
        <path d={`M${lahore} 128 C ${lahore} 70, ${eu} 70, ${eu} 116`} className="bps-band-arc" />
        <rect x={x(-8) - 8} y="116" width={x(-4) - x(-8) + 16} height="24" rx="12" className="bps-band-span" />
        <rect x={x(0) - 8} y="116" width={x(1) - x(0) + 16} height="24" rx="12" className="bps-band-span" />
        {hours.map((hour) => (
          <circle key={hour} cx={x(hour)} cy="128" r="2.5" className="bps-band-tick" />
        ))}
        <circle cx={lahore} cy="128" r="16" className="bps-band-halo" />
        <circle cx={lahore} cy="128" r="8" className="bps-band-here" />
      </svg>
      <ul className="bps-band-key" aria-hidden="true">
        <li style={{ left: `${(us / 536) * 100}%` }}>
          <strong>US</strong>9 to 13 hours behind
        </li>
        <li style={{ left: `${(eu / 536) * 100}%` }}>
          <strong>Europe</strong>4 to 5 behind
        </li>
        <li className="is-here">
          <strong>Lahore</strong>UTC+5
        </li>
      </ul>
    </div>
  );
}

/** A route that runs out: stations, then a gap where the page should be. */
export function LostArt() {
  return (
    <svg viewBox="0 0 320 120" className="bps-lost-art" aria-hidden="true" focusable="false">
      <path d="M16 84 C 70 84, 70 36, 124 36 S 178 84, 214 84" className="bps-lost-path" />
      <path d="M214 84 H296" className="bps-lost-gap" />
      <circle cx="16" cy="84" r="7" className="bps-lost-dot" />
      <circle cx="124" cy="36" r="7" className="bps-lost-dot" />
      <circle cx="214" cy="84" r="9" className="bps-lost-hot" />
      <circle cx="296" cy="84" r="9" className="bps-lost-open" />
    </svg>
  );
}
