"use client";

import { useEffect, useId, useState } from "react";
import { Logo } from "@/components/Logo";
import invoice from "@/app/vibe-code-cleanup/invoice-review.json";
import { useExhibit } from "./useExhibit";
import s from "./press.module.css";

function Cord() {
  const id = useId();
  return (
    <svg viewBox="0 0 490 290" className={s.cord} fill="none" aria-hidden="true">
      <defs>
        <path
          id={id}
          d="M0 253C185 259 54 44 171 51C246 56 229 219 143 194C72 173 149 13 306 17C397 19 403 77 510 64"
        />
      </defs>
      <use href={"#" + id} stroke="#152073" strokeWidth="19" y="13" opacity=".4" />
      <use href={"#" + id} stroke="#9d9faa" strokeWidth="16" y="2" />
      <use href={"#" + id} stroke="#d8d9de" strokeWidth="14" />
      <use href={"#" + id} stroke="#fff" strokeWidth="6" y="-3" opacity=".75" />
      <use href={"#" + id} stroke="#626982" strokeWidth="14" strokeDasharray=".4 2.7" opacity=".45" />
    </svg>
  );
}

function Ticket({ fixed }: { fixed: boolean }) {
  const bill = fixed ? invoice.after : invoice.before;
  return (
    <div className={s.ticket}>
      <div className={s.merchant}>
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M14 0v28M0 14h28M4 4l20 20M4 24 24 4M9 1l10 26M1 9l26 10M1 19 27 9M9 27 19 1"
            stroke="currentColor"
            strokeWidth="3"
          />
        </svg>
        Studio Day
      </div>
      <div className={s.number}>SAMPLE RECEIPT &nbsp; / &nbsp; INV-1042</div>
      <div className={s.items}>
        <div>
          Studio A · 2 hrs <span>$120.00</span>
        </div>
        <div>
          Discount <span>−$20.00</span>
        </div>
        <div>
          Tax (10%) <span>{bill.tax}</span>
        </div>
      </div>
      <div className={s.items}>
        <div>
          Invoice total <span>{bill.invoice}</span>
        </div>
        <div>
          Paid at checkout <span>{bill.checkout}</span>
        </div>
      </div>
      <div className={s.balance}>
        Balance due <strong>{bill.balance}</strong>
      </div>
      <div className={s.barcode} />
      <div className={s.stamp} data-paid={fixed}>
        {fixed ? "Paid" : "Due"}
      </div>
    </div>
  );
}

export function ReceiptPress() {
  const [runs, print] = useState(0);
  const { ref, visible, motion } = useExhibit<HTMLDivElement>();
  const fixed = runs % 2 === 1;

  useEffect(() => {
    if (!visible || !motion || runs !== 0) return;
    const timer = window.setTimeout(() => print(1), 3100);
    return () => window.clearTimeout(timer);
  }, [visible, motion, runs]);

  return (
    <div ref={ref} className={s.device}>
      <div className={s.machine}>
        <Cord />
        <div className={s.housing} aria-hidden="true">
          <div className={s.socket} />
          <div className={s.slot} />
          <div className={s.screw} />
          <div className={s.screw} />
          <div className={s.badge}>
            <Logo />
            bpulse
          </div>
          <div className={s.vents} />
        </div>
        <div className={s.feed} aria-hidden="true">
          {runs > 0 && (
            <div className={s.out} key={"old" + runs}>
              <Ticket fixed={!fixed} />
            </div>
          )}
          <div className={runs ? s.incoming : s.first} key={runs}>
            <Ticket fixed={fixed} />
          </div>
        </div>
        <button
          className={s.key}
          type="button"
          onClick={() => print((n) => n + 1)}
          aria-label={fixed ? "Print original receipt" : "Print fix for sample receipt"}
        >
          <span>
            {fixed ? "Original" : "Print fix"}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d="M5 9V3h14v6M6 17H2V9h20v8h-4M6 14h12v7H6z" />
            </svg>
          </span>
        </button>
      </div>
      <span className="bp-sr" aria-live="polite" aria-atomic="true">
        Sample invoice 1042. {fixed ? "After cleanup" : "Original"}. Paid {invoice.after.checkout}.
        Balance due {fixed ? invoice.after.balance : invoice.before.balance}.
      </span>
    </div>
  );
}
