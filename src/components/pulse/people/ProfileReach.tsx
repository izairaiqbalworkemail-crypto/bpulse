import { linkedInMilestone } from "@/content/profileHighlights";
import styles from "./ProfileReach.module.css";

export function ProfileReach({ id }: { id: string }) {
  if (!linkedInMilestone.people.includes(id)) return null;
  return (
    <p className={styles.reach}>
      <span aria-hidden>in</span>{linkedInMilestone.count} LinkedIn followers
    </p>
  );
}
