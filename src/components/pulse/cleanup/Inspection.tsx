import s from "./inspection.module.css";

/**
 * Hero exhibit: the actual service in one glance. A customer sends the
 * symptom. An engineer writes back with the cause, the numbers, and the next
 * step. Sample shop only; labelled as such.
 */
export function Inspection() {
  return (
    <figure className={s.inspect}>
      <div className={s.stage}>
        <article className={s.send}>
          <p className={s.kicker}>You send</p>
          <blockquote>
            Checkout took $110. Invoice 1042 still says I owe $2.
          </blockquote>
          <p className={s.meta}>Studio Day · INV-1042 · sample shop</p>
        </article>

        <article className={s.reply}>
          <p className={s.kicker}>An engineer writes back</p>
          <p className={s.cause}>
            Tax was calculated on $120. Checkout had already applied the $20
            discount, so the taxable amount is $100 and tax should be $10.
          </p>
          <dl>
            <div>
              <dt>Invoice total</dt>
              <dd>$110.00</dd>
            </div>
            <div>
              <dt>Paid at checkout</dt>
              <dd>$110.00</dd>
            </div>
            <div data-ok="">
              <dt>Balance due</dt>
              <dd>$0.00</dd>
            </div>
          </dl>
          <p className={s.next}>
            Next: fix the tax line and add a test for a discounted order.
          </p>
        </article>
      </div>
      <figcaption>
        Sample review. The first reply names the cause in writing. No repository
        access is needed for that first look.
      </figcaption>
    </figure>
  );
}
