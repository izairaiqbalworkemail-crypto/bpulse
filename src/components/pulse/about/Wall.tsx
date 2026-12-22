import type { CSSProperties } from "react";
import Link from "next/link";
import { Portrait } from "@/components/pulse/Portrait";
import { getSpecialist } from "@/content/specialists";

/**
 * The studio wall. All twelve people, hung at different sizes on one modular
 * grid, with a few plain colour fields between them. Each frame opens that
 * person's profile. Sizes are kept honest to the photograph each person has
 * published; someone without one is shown as their initials.
 *
 * A place is "column / row / columns wide / rows tall" on a ten-column wall
 * at desktop width and on a six-column wall on a phone.
 */
type Place = [col: number, row: number, wide: number, tall: number];

type Frame = {
  id: string;
  cut: "square" | "round" | "arch" | "pill";
  tone?: "mist" | "mint" | "coral";
  at: Place;
  small: Place;
  /** The widest this frame is ever drawn, in CSS pixels. */
  px: number;
};

const frames: Frame[] = [
  { id: "fizza", cut: "square", at: [3, 1, 3, 3], small: [1, 1, 3, 3], px: 240 },
  { id: "moiz", cut: "arch", at: [6, 1, 3, 4], small: [4, 1, 3, 4], px: 240 },
  { id: "aneeb", cut: "square", at: [9, 2, 2, 3], small: [1, 4, 2, 3], px: 160 },
  { id: "zaira", cut: "square", tone: "mist", at: [1, 2, 2, 2], small: [5, 5, 2, 2], px: 160 },
  { id: "hassan", cut: "square", at: [1, 4, 2, 3], small: [1, 7, 2, 3], px: 160 },
  { id: "najiullah", cut: "round", at: [3, 4, 2, 2], small: [3, 5, 2, 2], px: 160 },
  { id: "suhaib", cut: "square", at: [5, 5, 3, 3], small: [3, 7, 3, 3], px: 240 },
  { id: "mehak", cut: "round", tone: "mint", at: [3, 6, 2, 2], small: [1, 10, 2, 2], px: 160 },
  { id: "hamza", cut: "square", at: [8, 5, 2, 2], small: [3, 10, 2, 2], px: 160 },
  { id: "mazar", cut: "pill", tone: "coral", at: [10, 5, 1, 2], small: [6, 7, 1, 2], px: 80 },
  { id: "madiha", cut: "square", at: [8, 7, 3, 2], small: [5, 10, 2, 3], px: 240 },
  { id: "abdullah", cut: "square", at: [1, 7, 2, 2], small: [2, 12, 2, 2], px: 160 },
];

type Field = {
  kind: "disc" | "quarter" | "bar" | "block" | "ring";
  at: Place;
  small: Place;
};

const fields: Field[] = [
  { kind: "disc", at: [9, 1, 1, 1], small: [3, 4, 1, 1] },
  { kind: "quarter", at: [5, 4, 1, 1], small: [6, 9, 1, 1] },
  { kind: "block", at: [3, 8, 2, 1], small: [4, 12, 1, 1] },
  { kind: "ring", at: [1, 1, 1, 1], small: [1, 12, 1, 1] },
  { kind: "bar", at: [10, 1, 1, 1], small: [4, 13, 1, 1] },
];

function place(at: Place, small: Place) {
  return {
    "--c": `${at[0]} / span ${at[2]}`,
    "--r": `${at[1]} / span ${at[3]}`,
    "--mc": `${small[0]} / span ${small[2]}`,
    "--mr": `${small[1]} / span ${small[3]}`,
  } as CSSProperties;
}

export function Wall() {
  return (
    <div className="bpa-wall-box">
    <div className="bpa-wall">
      {fields.map((field, index) => (
        <span
          key={field.kind}
          aria-hidden="true"
          className={`bpa-field bpa-field-${field.kind}`}
          style={{ ...place(field.at, field.small), "--i": index + 3 } as CSSProperties}
        />
      ))}
      {frames.map((frame, index) => {
        const person = getSpecialist(frame.id);
        const classes = [
          "bpa-frame",
          `bpa-frame-${frame.cut}`,
          frame.tone ? `bpa-frame-${frame.tone}` : "",
          frame.at[1] + frame.at[3] > 8 ? "bpa-frame-low" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <Link
            key={frame.id}
            href={`/team/${frame.id}`}
            className={classes}
            style={{ ...place(frame.at, frame.small), "--i": index } as CSSProperties}
            aria-label={`${person.name}, ${person.role}`}
          >
            <Portrait
              person={person}
              className="bpa-frame-face"
              sizes={`(max-width: 760px) 50vw, ${frame.px}px`}
            />
            <span className="bpa-frame-name" aria-hidden="true">
              <b>{person.name}</b>
              <span>{person.role}</span>
            </span>
          </Link>
        );
      })}
    </div>
    </div>
  );
}
