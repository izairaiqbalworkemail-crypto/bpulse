"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Arrow } from "./bits";
import type { PeopleData } from "./data";
import { useSeen } from "./useSeen";
import s from "./People.module.css";

/**
 * Episode 6. The whole team in one equal strip; choosing a need wires the
 * people whose discipline fits it down to their cards. Every need's cards are
 * in the HTML; the script only decides which set is shown.
 */
export function People({ data, portraits }: { data: PeopleData; portraits: Record<string, ReactNode> }) {
  const [need, setNeed] = useState(data.needs[0].id);
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  /* The wires are drawn in pixels once the stage is measured; before that, in percentages. */
  const [width, setWidth] = useState<number | null>(null);
  const phase = useSeen(ref);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => setWidth(Math.round(node.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const order = data.people.map((person) => person.id);
  const active = data.needs.find((item) => item.id === need) ?? data.needs[0];

  return (
    <div ref={ref} className={s.board} data-phase={phase}>
      <fieldset className={s.switch}>
        <legend className={s.legend}>What do you need?</legend>
        <div className={s.options}>
          {data.needs.map((item) => (
            <label key={item.id} className={s.option} data-on={item.id === need || undefined}>
              <input
                type="radio"
                name="l5-need"
                value={item.id}
                checked={item.id === need}
                onChange={() => {
                  setNeed(item.id);
                  setOpen(null);
                }}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Link href="/team" className={s.quiet}>
        All {data.people.length} profiles
        <Arrow />
      </Link>

      <div className={s.stage} ref={stage}>
        <ul className={s.strip} aria-label="The team">
          {data.people.map((person) => (
            <li key={person.id} data-on={active.people.includes(person.id) || undefined}>
              <Link href={person.href} aria-label={`${person.name}, ${person.role}`}>
                <span className={s.face}>{portraits[person.id]}</span>
                <span className={s.first} aria-hidden="true">
                  {person.first}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {data.needs.map((item) => {
          const shown = order.filter((id) => item.people.includes(id));
          const on = item.id === need;
          return (
            <div key={item.id} className={s.panel} hidden={!on} data-count={shown.length}>
              <svg
                className={s.wires}
                viewBox={width ? `0 0 ${width} 56` : "0 0 100 56"}
                preserveAspectRatio="none"
                data-measured={width ? "" : undefined}
                aria-hidden="true"
              >
                {shown.map((id, j) => {
                  const span = width ?? 100;
                  const from = Math.round(((order.indexOf(id) + 0.5) / order.length) * span * 10) / 10;
                  const to = Math.round(((j + 0.5) / shown.length) * span * 10) / 10;
                  return (
                    <path
                      key={id}
                      d={`M${from} 0 C${from} 32 ${to} 24 ${to} 56`}
                      style={{ animationDelay: `${j * 90}ms`, "--len": Math.ceil(Math.abs(to - from) + 64) } as CSSProperties}
                    />
                  );
                })}
              </svg>
              <ul className={s.cards} aria-label={`People for: ${item.label}`}>
                {shown.map((id, j) => {
                  const person = data.people.find((entry) => entry.id === id);
                  if (!person) return null;
                  const key = `${item.id}-${id}`;
                  return (
                    <li
                      key={id}
                      className={s.card}
                      data-open={open === key || undefined}
                      style={{ animationDelay: `${260 + j * 90}ms` }}
                    >
                      <div className={s.who}>
                        <span className={s.photo}>{portraits[id]}</span>
                        <p className={s.name}>{person.name}</p>
                        <p className={s.role}>{person.role}</p>
                      </div>
                      <ul className={s.strengths} aria-label="Strong at">
                        {person.strengths.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                      <div className={s.swap}>
                        <div className={s.rest}>
                          <p className={s.stack}>{person.stack.join(" · ")}</p>
                          <button
                            type="button"
                            className={s.ask}
                            aria-expanded={open === key}
                            aria-controls={`l5-bring-${key}`}
                            onClick={() => setOpen(open === key ? null : key)}
                          >
                            <svg viewBox="0 0 16 16" aria-hidden="true">
                              <path d="M8 3.5v9M3.5 8h9" />
                            </svg>
                            What to bring {person.first}
                          </button>
                        </div>
                        <p id={`l5-bring-${key}`} className={s.bring}>
                          {person.bring}
                        </p>
                      </div>
                      <Link href={person.href} className={s.more}>
                        {person.first}&rsquo;s{" "}
                        <span>
                          profile
                          <Arrow />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      {data.note ? (
        <figure className={s.note}>
          <span className={s.noteFace}>{portraits[data.note.id]}</span>
          <blockquote>
            <p>{data.note.text}</p>
          </blockquote>
          <figcaption>
            <Link href={data.note.href}>{data.note.name}</Link>, {data.note.role}, {data.note.place}
          </figcaption>
        </figure>
      ) : null}
    </div>
  );
}
