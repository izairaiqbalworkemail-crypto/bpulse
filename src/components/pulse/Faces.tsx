import type { Lot } from "@/content/types";
import { creditsFor } from "@/content/credits";
import { Portrait } from "./Portrait";

/** The people credited on a product, as a short row of faces. */
export function Faces({ lot, max = 4 }: { lot: Lot; max?: number }) {
  const credits = creditsFor(lot).slice(0, max);
  if (credits.length === 0) return null;
  return (
    <span className="bp-faces" title={credits.map((c) => c.person.name).join(", ")}>
      {credits.map(({ person }) => (
        <Portrait key={person.id} person={person} sizes="30px" />
      ))}
    </span>
  );
}
