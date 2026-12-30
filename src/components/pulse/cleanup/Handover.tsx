import s from "./handover.module.css";

const items = [
  ["Cause", "Tax used the full $120. Checkout had already taken the discount."],
  ["Fix", "Tax now uses the $100 paid. Invoice total is $110."],
  ["Test", "A discounted order expects $110 and a $0 balance."],
  ["Handover", "You get the code, the test results, and the rollback steps."],
] as const;

/** Process exhibit: the written repair, not a device. */
export function Handover() {
  return (
    <figure className={s.board}>
      <header>
        <p>Sample repair</p>
        <strong>Invoice 1042</strong>
      </header>
      <ol>
        {items.map(([title, body]) => (
          <li key={title}>
            <b>{title}</b>
            <p>{body}</p>
          </li>
        ))}
      </ol>
      <figcaption>
        Illustrative handover for the sample shop. A real repair follows the same four written steps.
      </figcaption>
    </figure>
  );
}
