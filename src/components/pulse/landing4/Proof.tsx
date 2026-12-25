"use client";

import { useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Arrow, Rv, reducedMotion, useSeen } from "./bits";
import l from "./l4.module.css";
import s from "./Proof.module.css";

export type Study = {
  id: string;
  name: string;
  href: string;
  status: string;
  art: string | null;
  problem: string;
  stack: string[];
};

function Cover({ study, index }: { study: Study; index: number }) {
  const [ref, seen] = useSeen<HTMLElement>("0px 0px -10% 0px");
  const [open, setOpen] = useState(false);

  const tilt = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || reducedMotion()) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
    event.currentTarget.style.setProperty("--my", (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
  };
  const level = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--mx", "0");
    event.currentTarget.style.setProperty("--my", "0");
  };

  return (
    <article
      ref={ref}
      className={s.card}
      data-n={index}
      data-in={seen ? "" : undefined}
      data-open={open ? "" : undefined}
      onPointerMove={tilt}
      onPointerLeave={level}
    >
      <div className={s.tilt}>
        <Link href={study.href} className={s.art} aria-label={`${study.name}, ${study.status.toLowerCase()}`}>
          {study.art && (
            <Image src={study.art} alt="" fill sizes="(max-width: 899px) 86vw, (max-width: 1700px) 60vw, 1000px" />
          )}
        </Link>
        <span className={s.curtain} aria-hidden />
        <div className={s.peek} id={`l4-peek-${study.id}`}>
          <p>{study.problem}</p>
          <ul>
            {study.stack.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className={s.cap}>
          <span>
            <strong>{study.name}</strong>
            <small>{study.status}</small>
          </span>
          <button
            type="button"
            className={s.toggle}
            aria-expanded={open}
            aria-controls={`l4-peek-${study.id}`}
            aria-label={`${open ? "Hide" : "Show"} the problem and stack for ${study.name}`}
            onClick={() => setOpen(!open)}
          >
            <svg viewBox="0 0 20 20" aria-hidden>
              <path d="M10 4v12M4 10h12" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}

export function Proof({ studies, count }: { studies: Study[]; count: number }) {
  return (
    <section id="work" className={`${l.sec} ${s.proof}`} aria-labelledby="l4-work-title">
      <div className={l.shell}>
        <Rv className={l.head}>
          <h2 id="l4-work-title" className={l.h2}>
            Engineering you can <em>inspect.</em>
          </h2>
          <div className={s.side}>
            <p className={l.lede}>These are engineering studies, not client deliveries.</p>
            <Link href="/work" className={l.more}>
              All {count} studies <Arrow />
            </Link>
          </div>
        </Rv>
        <div className={s.row}>
          {studies.map((study, index) => (
            <Cover key={study.id} study={study} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
