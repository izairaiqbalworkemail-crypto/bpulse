import { Explorer } from "./Explorer";

/**
 * Capabilities on the homepage: the expertise explorer, framed as a sheet.
 */
export function Capabilities() {
  return (
    <div className="bp-under-mist">
      <section
        id="capabilities"
        className="bp-block bp-sheet bp-sheet-white"
        aria-labelledby="bp-caps-title"
      >
        <div className="bp-shell">
          <Explorer
            heading={
              <div className="bp-head">
                <p className="bp-label">Capabilities</p>
                <h2 id="bp-caps-title" className="bp-display">
                  Start from a need, a person or a project.
                </h2>
                <p className="bp-lede">
                  Choose anything below and see what it is connected to: who does it, where it has
                  been done, and what you would walk away with.
                </p>
              </div>
            }
          />
        </div>
      </section>
    </div>
  );
}
