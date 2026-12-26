"use client";

import { useEffect, useRef, useState } from "react";
import type { BoardData } from "./data";
import { FieldIcon } from "./icons";
import s from "./i5.module.css";

type Focus = { side: "field" | "problem"; id: string };

export const FIELD_EVENT = "i5:field";

/**
 * The hero switchboard: fields on the left, the engineering problems they
 * share on the right. A wire means at least one project record in that field
 * involves that problem. It plays through the fields until someone points.
 */
export function Board({ data }: { data: BoardData }) {
  const { fields, problems } = data;
  const [focus, setFocus] = useState<Focus>({ side: "field", id: fields[0].id });
  const held = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    const timer = window.setInterval(() => {
      if (held.current || document.hidden) return;
      i = (i + 1) % fields.length;
      setFocus({ side: "field", id: fields[i].id });
    }, 2800);
    return () => window.clearInterval(timer);
  }, [fields]);

  const hold = (next: Focus) => {
    held.current = true;
    setFocus(next);
  };

  const linked = (fieldId: string, problemId: string) =>
    focus.side === "field"
      ? focus.id === fieldId
      : focus.id === problemId;
  const fieldLit = (id: string) =>
    focus.side === "field"
      ? focus.id === id
      : Boolean(problems.find((p) => p.id === focus.id)?.inField[id]);
  const problemLit = (id: string) =>
    focus.side === "problem"
      ? focus.id === id
      : Boolean(problems.find((p) => p.id === id)?.inField[focus.id]);

  const H = 600;
  const yOf = (i: number, n: number) => ((i + 0.5) / n) * H;
  const wires = fields.flatMap((field, fi) =>
    problems.flatMap((problem, pi) => {
      if (!problem.inField[field.id]) return [];
      const a = yOf(fi, fields.length);
      const b = yOf(pi, problems.length);
      return [
        {
          key: `${field.id}-${problem.id}`,
          d: `M0 ${a} C46 ${a} 54 ${b} 100 ${b}`,
          on: linked(field.id, problem.id),
        },
      ];
    }),
  );

  const activeField = focus.side === "field" ? fields.find((f) => f.id === focus.id) : null;
  const activeProblem =
    focus.side === "problem" ? problems.find((p) => p.id === focus.id) : null;
  const shared = activeField
    ? problems.filter((p) => p.inField[activeField.id]).length
    : 0;

  const openField = (event: React.MouseEvent, id: string) => {
    const target = document.getElementById("fields");
    if (!target) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent(FIELD_EVENT, { detail: id }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <figure className={s.board} onMouseLeave={() => (held.current = false)}>
      <div className={s.boardHead} aria-hidden="true">
        <span>Fields</span>
        <span>Engineering problems they share</span>
      </div>
      <div
        className={s.boardGrid}
        style={{ "--rows": problems.length } as React.CSSProperties}
      >
        <ul className={s.colL} aria-label="Fields">
          {fields.map((field) => (
            <li key={field.id}>
              <a
                href={`?field=${field.id}#fields`}
                className={s.node}
                data-on={fieldLit(field.id) || undefined}
                onMouseEnter={() => hold({ side: "field", id: field.id })}
                onFocus={() => hold({ side: "field", id: field.id })}
                onClick={(event) => openField(event, field.id)}
              >
                <FieldIcon id={field.id} className={s.nodeIcon} />
                <span className={s.nodeName}>{field.short}</span>
                <span className={s.nodeMeta}>{field.records}</span>
              </a>
            </li>
          ))}
        </ul>
        <svg
          className={s.wires}
          viewBox={`0 0 100 ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          {wires.map((wire) => (
            <path key={wire.key} d={wire.d} className={s.wire} />
          ))}
          {wires
            .filter((wire) => wire.on)
            .map((wire) => (
              <g key={wire.key}>
                <path d={wire.d} className={s.wireOn} />
                <path d={wire.d} className={s.wireFlow} />
              </g>
            ))}
        </svg>
        <ul className={s.colR} aria-label="Engineering problems shared across fields">
          {problems.map((problem) => (
            <li key={problem.id}>
              <a
                href={problem.href}
                className={`${s.node} ${s.nodeR}`}
                data-on={problemLit(problem.id) || undefined}
                onMouseEnter={() => hold({ side: "problem", id: problem.id })}
                onFocus={() => hold({ side: "problem", id: problem.id })}
              >
                <span className={s.nodeName}>{problem.name}</span>
                <span className={s.nodeMeta}>
                  {problem.fieldCount}/{fields.length}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className={s.boardFoot} aria-live="off">
        <i aria-hidden="true" />
        {activeField ? (
          <span>
            <b>{activeField.short}</b>: {activeField.records} project records, {shared} of
            these {problems.length} problems.
          </span>
        ) : activeProblem ? (
          <span>
            <b>{activeProblem.name}</b> appears in {activeProblem.fieldCount} of{" "}
            {fields.length} fields.
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
