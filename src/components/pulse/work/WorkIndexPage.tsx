import { projects } from "@/content/projects";
import { Catalog } from "./Catalog";
import { catalogFor } from "./data";
import { WorkCta } from "./parts";

export function WorkIndexPage() {
  return (
    <div className="bp-page bpw">
      <div className="bp-shell">
        <Catalog {...catalogFor(projects)} />
      </div>
      <WorkCta />
    </div>
  );
}
