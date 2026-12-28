import { Portrait } from "@/components/pulse/Portrait";
import { specialistFor } from "@/lib/workspace/projection";
import styles from "@/app/workspace/workspace.module.css";

/**
 * A richer engineer card: who they are, what they work on, and how they think.
 * All of it from the published profile — nothing invented.
 */
export function EngineerSpotlight({ slug }: { slug: string | null }) {
  const person = specialistFor(slug);
  if (!person) return null;

  return (
    <div>
      <div className={styles.spotlight}>
        <Portrait person={person} sizes="64px" className={styles.spotlightPortrait} />
        <div>
          <p className={styles.spotlightName}>{person.name}</p>
          <p className={styles.spotlightRole}>{person.role}</p>
        </div>
      </div>
      {person.focus.length ? (
        <div className={styles.spotlightFocus}>
          {person.focus.slice(0, 4).map((item) => (
            <span key={item} className={styles.focusTag}>
              {item}
            </span>
          ))}
        </div>
      ) : null}
      {person.philosophy ? <p className={styles.spotlightQuote}>“{person.philosophy}”</p> : null}
    </div>
  );
}
