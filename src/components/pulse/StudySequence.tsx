import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useInView, useReducedMotion } from "motion/react";
import type { ProjectEntry } from "@/content/projects";
import s from "./StudySequence.module.css";

// Illustrative inputs only. Project names, workflow and attribution live in the public register.
const demos: Record<
  string,
  { symbol: string; frames: [string, string, string, string] }
> = {
  deepidv: {
    symbol: "identity",
    frames: [
      "Document · Face match · Screening",
      "Move screening before face match",
      "Use the saved flow in the app",
      "Run checks in the new order",
    ],
  },
  myusta: {
    symbol: "search",
    frames: [
      "“There’s a leak under my sink.”",
      "Plumbing · Repair · Nearby",
      "Sort local matches by rating",
      "Choose an available time",
    ],
  },
  sully: {
    symbol: "clinical",
    frames: [
      "Visit 04 · Follow-up",
      "Normalise the visit fields",
      "Link the visit to one patient",
      "Show the same visit in the dashboard",
    ],
  },
  fullscript: {
    symbol: "stock",
    frames: [
      "Filter available products",
      "Add the last item to the cart",
      "A second buyer takes the last unit",
      "Show the change before payment",
    ],
  },
  minio: {
    symbol: "cloud",
    frames: [
      "Select report.pdf",
      "Assign reports/04/document",
      "Write the file to object storage",
      "Read it back with the same key",
    ],
  },
  relay: {
    symbol: "note",
    frames: [
      "“Can we bring the release forward?”",
      "Link the request to its conversation",
      "A person reviews the draft",
      "Assign a follow-up to the owner",
    ],
  },
  boolerize: {
    symbol: "search",
    frames: [
      "React · TypeScript · Remote",
      "(React AND TypeScript) AND remote",
      "Save as ‘Frontend’",
      "Find the saved query by name",
    ],
  },
  nexacare: {
    symbol: "clinical",
    frames: [
      "Ask about the next appointment",
      "Check the caller’s permissions",
      "Read only permitted fields",
      "Return the appointment time",
    ],
  },
  wearmeout: {
    symbol: "image",
    frames: [
      "Check the design request",
      "Prepare a print preview",
      "Review the artwork separately",
      "Wait for human approval",
    ],
  },
};

const drawings: Record<string, string[]> = {
  identity: Array.from({ length: 10 }, (_, i) => {
    const r = 4 + i * 3.05;
    return `M${40 - r} ${52 + i * 1.1}V37a${r} ${r} 0 0 1 ${2 * r} 0q0 ${20 + i * 1.65} ${-10 + i * 0.6} ${29 + i * 0.33}`;
  }),
  search: [
    "M56 34a23 23 0 1 1-46 0a23 23 0 1 1 46 0M50 51l19 19",
    "M20 34h26M33 21v26",
    "M12 67h25M12 72h17",
  ],
  clinical: [
    "M10 15h60v50H10zM16 21h16M10 27h60",
    "M0 46h23l6-10 8 21 7-28 6 17h30",
    "M16 60h9",
  ],
  cloud: [
    "M10 16a30 9 0 1 0 60 0a30 9 0 1 0-60 0v47a30 9 0 0 0 60 0V16",
    "M10 31a30 9 0 0 0 60 0M10 47a30 9 0 0 0 60 0",
    "M55 29h6m-6 16h6m-6 16h6",
  ],
  stock: [
    "M8 23 40 7l32 16v33L40 73 8 56zM8 23l32 17 32-17M40 40v33",
    "M24 15l32 17v13M13 48l15 8",
  ],
  image: [
    "M8 14h64v52H8zM8 57l23-24 18 19 10-9 13 13",
    "M57 29a6 6 0 1 1-12 0a6 6 0 1 1 12 0",
  ],
  note: ["M8 13h64v42H39L20 69V55H8z", "M20 26h39M20 34h31M20 42h19"],
};

export function StudySequence({ project }: { project: ProjectEntry }) {
  const demo = demos[project.id];
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.42 });
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!visible || reduced || !playing) return;
    const t = setTimeout(() => {
      if (step === 3) setPlaying(false);
      else setStep(step + 1);
    }, 2500);
    return () => clearTimeout(t);
  }, [visible, playing, reduced, step]);
  if (!demo) return null;
  return (
    <div className={s.sequence} ref={ref}>
      <div className={s.meta}>
        <span>Example workflow</span>
        <button
          type="button"
          onClick={() => {
            if (!ready || reduced) {
              setStep((step + 1) % 4);
              setPlaying(false);
              return;
            }
            if (!playing && step === 3) setStep(0);
            setPlaying(!playing);
          }}
        >
          {!ready || reduced
            ? "Next →"
            : playing
              ? "Ⅱ  Pause"
              : step === 3
                ? "↻  Replay"
                : "▷  Play"}
        </button>
      </div>
      <div className={s.frame}>
        <svg
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          data-active={visible}
          key={step}
        >
          {drawings[demo.symbol].map((d, i) => (
            <path
              key={d}
              d={d}
              pathLength="1"
              style={{ animationDelay: i * 0.044 + "s" }}
            />
          ))}
        </svg>
        <div key={project.flow[step]}>
          <b>{project.flow[step]}</b>
          <p>{demo.frames[step]}</p>
        </div>
      </div>
      <div
        className={s.scrub}
        role="group"
        aria-label={project.name + " workflow steps"}
      >
        {project.flow.map((label, i) => (
          <button
            key={label}
            aria-pressed={i === step}
            aria-label={"Step " + (i + 1) + " · " + label}
            type="button"
            onClick={() => {
              setStep(i);
              setPlaying(false);
            }}
            data-complete={i <= step}
          >
            <span>0{i + 1}</span>
            <i />
          </button>
        ))}
      </div>
    </div>
  );
}
