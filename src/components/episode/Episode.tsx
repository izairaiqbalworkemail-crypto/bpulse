import type { ReactNode } from "react";
import { Reveal, Rise } from "@/components/landing/Reveal";

export type EpisodeTone = "paper" | "milk" | "cocoa" | "signal";

const surface: Record<EpisodeTone, string> = {
  paper: "em-section bg-paper text-quill",
  milk: "em-section bg-porcelain-2 text-quill",
  cocoa: "em-section em-dark",
  signal: "em-section em-dark",
};

const kickerTone: Record<EpisodeTone, string> = {
  paper: "text-mute",
  milk: "text-mute",
  cocoa: "text-porcelain/60",
  signal: "text-porcelain/60",
};

const headingTone: Record<EpisodeTone, string> = {
  paper: "text-headline",
  milk: "text-headline",
  cocoa: "text-porcelain",
  signal: "text-porcelain",
};

const dekTone: Record<EpisodeTone, string> = {
  paper: "text-quill",
  milk: "text-quill",
  cocoa: "text-read",
  signal: "text-read",
};

type EpisodeSize = "short" | "default" | "tall";

type EpisodeProps = {
  labelledBy?: string;
  children: ReactNode;
  tone?: EpisodeTone;
  size?: EpisodeSize;
};

const roomPad: Record<EpisodeSize, string> = {
  short: "py-16 md:py-24",
  default: "py-20 md:py-32",
  tall: "py-24 md:py-40",
};

/**
 * One room on the ribbon. Porcelain or navy. Lime never fills the room.
 */
export function Episode({
  labelledBy,
  children,
  tone = "paper",
  size = "default",
}: Readonly<EpisodeProps>) {
  return (
    <section
      id={labelledBy}
      aria-labelledby={labelledBy ? `${labelledBy}-heading` : undefined}
      className={`ribbon relative scroll-mt-[5.75rem] md:scroll-mt-28 ${surface[tone]} ${roomPad[size]}`}
    >
      <div className="em-shell">{children}</div>
    </section>
  );
}

type EpisodeHeadProps = {
  n: string;
  kicker: string;
  id: string;
  heading: string;
  tone?: EpisodeTone;
  aside?: ReactNode;
  children?: ReactNode;
};

export function EpisodeHead({
  n,
  kicker,
  id,
  heading,
  tone = "paper",
  aside,
  children,
}: Readonly<EpisodeHeadProps>) {
  return (
    <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0 max-w-[46rem]">
        <Reveal>
          <p
            className={`font-plex-mono text-[11px] uppercase tracking-[0.16em] ${kickerTone[tone]}`}
          >
            {n} · {kicker}
          </p>
        </Reveal>
        <Rise delay={0.06}>
          <h2
            id={`${id}-heading`}
            className={`em-h2 mt-5 ${headingTone[tone]}`}
          >
            {heading}
          </h2>
        </Rise>
        {children ? (
          <Reveal delay={0.1}>
            <p
              className={`mt-5 max-w-[52ch] text-[1.0625rem] leading-[1.6] ${dekTone[tone]}`}
            >
              {children}
            </p>
          </Reveal>
        ) : null}
      </div>
      {aside ? (
        <Reveal delay={0.16} className="shrink-0 pb-1">
          {aside}
        </Reveal>
      ) : null}
    </div>
  );
}