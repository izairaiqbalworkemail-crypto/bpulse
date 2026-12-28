import Link from "next/link";

import { Portrait } from "@/components/pulse/Portrait";
import { findSpecialist } from "@/content/specialists";
import styles from "@/app/workspace/workspace.module.css";

/**
 * The responsible engineer. Reuses the platform's own Portrait, so a person
 * without a published photograph is shown as their initials, never a stand-in.
 */
export function Engineer({
  slug,
  name,
  profile,
}: {
  slug: string | null;
  name: string | null;
  profile: string | null;
}) {
  const person = slug ? findSpecialist(slug) : undefined;

  return (
    <div className={styles.engineer}>
      {person ? <Portrait person={person} sizes="52px" className={styles.portrait} /> : null}
      <div>
        {name && profile ? (
          <Link className={styles.engineerName} href={profile}>
            {name}
          </Link>
        ) : (
          <span className={styles.engineerName}>{name ?? "To be assigned"}</span>
        )}
        {person ? <span className={styles.engineerRole}>{person.role}</span> : null}
        {profile ? (
          <Link className={styles.profileLink} href={profile}>
            View profile <span aria-hidden="true">↗</span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
