import { PrimaryAction } from "../landing2/bits";
import { reviewLine } from "./copy";
import v from "./v3.module.css";

/** The one action again, where a visitor has just seen enough to decide. */
export function Ask({ title }: { title: string }) {
  return (
    <div className={v.ask}>
      <div>
        <strong>{title}</strong>
        <p>{reviewLine}</p>
      </div>
      <PrimaryAction />
    </div>
  );
}
