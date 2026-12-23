import Link from "next/link";
import { ladder } from "@/content/ladder";
import type { StartEnquiry } from "./useHomePath";
import s from "./Landing.module.css";
import styles from "./Engagement.module.css";

const [review, session, check, slice] = ladder;
const offers = [
  {item: session, title: "Plan your build", detail: "Work with a senior engineer to define the scope and budget."},
  {item: check, title: "Review an existing app", detail: "Find out which parts to keep, repair or rebuild."},
  {item: slice, title: "Launch your first feature", detail: "Put one working feature in your customers’ hands."},
];

export function Engagement({onStart}: {onStart: StartEnquiry}) {
  return (
    <section id="engagement" className={`${s.section} ${styles.pricing}`} aria-labelledby="bp-engagement-title">
      <div className="bp-shell">
        <header className={s.heading}>
          <div className={s.sectionIntro}>
            <h2 className={s.title} id="bp-engagement-title">What it costs<span>.</span></h2>
            <p>Start with a free review or choose a fixed price for a specific job.</p>
          </div>
          <Link href="/pricing" className={s.textLink}>See all pricing <span aria-hidden>↗</span></Link>
        </header>
        <div className={styles.offers}>
          <div className={styles.review}>
            <p>{review.meter}</p>
            <h3>{review.price} project review</h3>
            <p>Share the idea you’ve been thinking about or the problem you can’t get past. We’ll write back with what we’d try first.</p>
            <div className={s.actions}>
              <button type="button" className="bp-btn bp-btn-pulse" onClick={()=>onStart()}>Get a free review <span aria-hidden>→</span></button>
              <Link href={review.href} className={s.textLink}>What’s included <span aria-hidden>↗</span></Link>
            </div>
          </div>
          <ul className={styles.list}>
            {offers.map(({item, title, detail})=>(
              <li key={item.id}>
                <Link href={item.href}>
                  <div>
                    <h3>{title}</h3>
                    <p>{detail}</p>
                    <span>{item.name} · {item.meter}</span>
                  </div>
                  <strong>{item.price} <span aria-hidden>↗</span></strong>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
