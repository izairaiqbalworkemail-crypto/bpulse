import { perklyPage } from "@/content/perkly";
import { SymbolIcon } from "./SymbolIcon";
import s from "./perkly.module.css";

export function PerklyPage() {
  return (
    <>
      <section className={s.practice}>
        <h2>From draft to prompt</h2>
        <p>Eight examples prepared for the companion. The current version uses rules in your browser.</p>
        <ul className={s.samples} tabIndex={0} aria-label="Scroll through prompt examples">
          {perklyPage.professions.map((item) => (
            <li key={item.name}>
              <h3>{item.name}</h3>
              <small>Draft</small>
              <p>{item.draft}</p>
              <small>Improved prompt</small>
              <p>{item.improved}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.split}>
        <h2>Proposed sponsor allocation</h2>
        <p>
          For an eligible sponsored view, Perkly proposes this split. Campaigns are simulated. Earnings
          and withdrawals are unavailable.
        </p>
        <div aria-hidden="true">
          {perklyPage.allocation.map((item) => (
            <span key={item.who} style={{ width: item.share }} />
          ))}
        </div>
        <ul>
          {perklyPage.allocation.map((item) => (
            <li key={item.who}>
              <strong>{item.share}</strong> {item.who}
            </li>
          ))}
        </ul>
      </section>
      <section className={s.privacy}>
        <h2>What stays private</h2>
        <ul>
          {perklyPage.privacy.map((line) => (
            <li key={line}>
              <SymbolIcon name="shield" />
              {line}
            </li>
          ))}
        </ul>
      </section>
      <section className={s.engineering}>
        <h2>Inside the extension and platform</h2>
        <ul>
          {perklyPage.engineering.map((item) => (
            <li key={item.name}>
              <h3>{item.name}</h3>
              <p>{item.line}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
