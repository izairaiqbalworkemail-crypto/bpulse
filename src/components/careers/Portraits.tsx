"use client";

import Image from "next/image";
import { useState } from "react";
import s from "./talent.module.css";

type Portrait = { id: string; name: string; photo: string; connection: string };

export function Portraits({ people }: { people: Portrait[] }) {
  const [frame, setFrame] = useState(0);
  const person = people[frame];
  const turn = (step: number) =>
    setFrame((n) => (n + step + people.length) % people.length);
  const offsets = people.length >= 3 ? [-1, 0, 1] : [0];

  return (
    <>
      <div className={s.print} aria-hidden="true">
        {offsets.map((offset) => {
          const p = people[(frame + offset + people.length) % people.length];
          return (
            <div key={offset} className={s.panel}>
              <div key={p.id} className={s.negative} data-person={p.id}>
                <Image
                  src={p.photo}
                  alt=""
                  fill
                  sizes="(max-width: 520px) 352px, 800px"
                  preload={offset === 0}
                  fetchPriority={offset === 0 ? "high" : "auto"}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className={s.folio} role="group" aria-label="Featured portrait">
        <a href={"/team/" + person.id} aria-live="polite" aria-atomic="true">
          <span>{person.name}</span>
          <small>{person.connection}</small>
        </a>
        {people.length > 1 && (
          <div>
            <button
              type="button"
              onClick={() => turn(-1)}
              aria-label="Previous portrait"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => turn(1)}
              aria-label="Next portrait"
            >
              →
            </button>
          </div>
        )}
      </div>
    </>
  );
}
