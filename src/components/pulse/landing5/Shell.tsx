import type { ReactNode } from "react";
import s from "./shell.module.css";

/** The page frame: tokens, ground and overflow guard for every episode. */
export function Page({ children }: { children: ReactNode }) {
  return <div className={s.page}>{children}</div>;
}

/** The 1312px container. Add `grid` for the 12 columns. */
export function Wrap({ children, grid, className }: { children: ReactNode; grid?: boolean; className?: string }) {
  return <div className={[s.wrap, grid ? s.grid : "", className ?? ""].filter(Boolean).join(" ")}>{children}</div>;
}

/**
 * One episode. Full-bleed ground, hairline on top, an optional heading block
 * (index, eyebrow, title, lede) set on the grid, then the episode's content.
 */
export function Section({
  id,
  tone = "cloud",
  index,
  eyebrow,
  title,
  lede,
  children,
}: {
  id: string;
  tone?: "cloud" | "white" | "tint";
  index?: string;
  eyebrow?: string;
  title?: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section id={id} className={s.section} data-tone={tone} aria-labelledby={title ? `${id}-title` : undefined}>
      <div className={s.wrap}>
        {title ? (
          <header className={`${s.grid} ${s.sectionHead}`}>
            <div>
              {eyebrow ? (
                <p className={s.eyebrow}>
                  {index ? <b>{index}</b> : null}
                  {eyebrow}
                </p>
              ) : null}
              <h2 id={`${id}-title`} className={s.h2}>
                {title}
              </h2>
            </div>
            {lede ? <p className={s.lede}>{lede}</p> : null}
          </header>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export { s as shell };
