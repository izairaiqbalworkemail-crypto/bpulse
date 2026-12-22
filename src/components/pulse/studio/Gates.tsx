import { crewGates } from "@/content/process";

/**
 * The five gates, in order. A gate is named by its number, so the number is
 * part of the name here and not an ornament.
 */
export function Gates() {
  return (
    <ol className="bps-gates-list">
      {crewGates.map((gate) => (
        <li key={gate.n} className="bps-gate">
          <div className="bps-gate-head">
            <p className="bp-chip bp-chip-mist">Gate {Number(gate.n)}</p>
            <h2 className="bps-gate-title">{gate.title}</h2>
          </div>
          <dl className="bps-gate-facts">
            <div>
              <dt>Mechanism</dt>
              <dd>{gate.mechanism}</dd>
            </div>
            <div>
              <dt>What it costs us</dt>
              <dd>{gate.costs}</dd>
            </div>
            <div className="is-proves">
              <dt>What it proves</dt>
              <dd>{gate.proves}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}
