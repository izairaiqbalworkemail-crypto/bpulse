/**
 * What is true, and what is not said. Two plain lists set as statements,
 * the second one quieter — no ticks, no crosses.
 */
export function Claims({ verified, notClaimed }: { verified: string[]; notClaimed: string[] }) {
  return (
    <div className="bpr-claims">
      <div className="bpr-claims-col">
        <h3 className="bpr-claims-head">What is true today</h3>
        <ul className="bpr-claims-list">
          {verified.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="bpr-claims-col bpr-claims-not">
        <h3 className="bpr-claims-head">What we do not claim</h3>
        <ul className="bpr-claims-list">
          {notClaimed.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
