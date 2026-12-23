import Link from "next/link";
import { Explorer } from "./Explorer";
import s from "./Landing.module.css";
import type { StartEnquiry } from "./useHomePath";
import styles from "./Capabilities.module.css";

export function Capabilities({
  initialNeed,
  onSelect,
  onStart,
}: {
  initialNeed: string;
  onSelect: (id: string) => void;
  onStart: StartEnquiry;
}) {
  return (
    <section
      id="capabilities"
      aria-labelledby="bp-capabilities-title"
      className={`${s.section} ${styles.network}`}
    >
      <div className="bp-shell">
        <header className={s.heading}>
          <div className={s.sectionIntro}>
            <h2 className={s.title} id="bp-capabilities-title">What do you need help with<span>?</span></h2>
            <p>Choose a goal to find the right people and see related work.</p>
          </div>
          <Link href="/missions" className={s.textLink}>All capabilities <span aria-hidden>↗</span></Link>
        </header>
          <Explorer
            initialNeed={initialNeed}
            onNeedChange={onSelect}
            onStart={onStart}
          />
      </div>
    </section>
  );
}
