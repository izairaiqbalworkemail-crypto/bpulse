import Image from "next/image";
import type { ReactNode } from "react";
import { Motion } from "./Motion";
import s from "./shell.module.css";

/** The page frame: tokens, ground, overflow guard and the one scroll driver. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className={s.page} data-l6>
      {children}
      <Motion />
    </div>
  );
}

/** The 1312px container. Add `grid` for the 12 columns. */
export function Wrap({ children, grid, className }: { children: ReactNode; grid?: boolean; className?: string }) {
  return <div className={[s.wrap, grid ? s.grid : "", className ?? ""].filter(Boolean).join(" ")}>{children}</div>;
}

type Tone = "cloud" | "white" | "blue" | "violet" | "coral" | "mint" | "ink";
type Layout = "giant" | "stepped" | "centre" | "poster";
/** [columns, rows] of each placeholder box in a band's sketch. */
export type Bones = [number, number, string?][];

function Heading({
  id,
  index,
  eyebrow,
  title,
  lede,
  layout,
  sketch,
}: {
  id: string;
  index?: string;
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  layout: Layout;
  sketch?: boolean;
}) {
  const Title = sketch ? "p" : "h2";
  const lines = Array.isArray(title) ? title : [title];
  return (
    <>
      <div>
        {eyebrow ? (
          <p className={s.eyebrow}>
            {index ? <b>{index}</b> : null}
            {eyebrow}
          </p>
        ) : null}
        <Title id={sketch ? undefined : `${id}-title`} className={s.h2}>
          {layout === "giant"
            ? lines.map((line, i) => (
                <span key={i}>
                  {line}
                  {i < lines.length - 1 ? " " : ""}
                </span>
              ))
            : lines.map((line, i) => <span key={i}>{line} </span>)}
        </Title>
      </div>
      {lede ? <p className={s.lede}>{lede}</p> : null}
    </>
  );
}

/**
 * One episode. A full-bleed coloured band; with scripts on, it arrives as its
 * blueprint (the same heading in outline, placeholder boxes with crosses) and
 * scroll wipes that away to the finished band underneath.
 */
export function Section({
  id,
  tone = "cloud",
  index,
  eyebrow,
  title,
  lede,
  layout = "stepped",
  wipe = "right",
  bones = [
    [7, 2],
    [5, 2],
  ],
  photo,
  backdrop,
  bare,
  children,
}: {
  id: string;
  tone?: Tone;
  index?: string;
  eyebrow?: string;
  /** One node, or an array of lines for the giant layout. */
  title?: ReactNode;
  lede?: ReactNode;
  layout?: Layout;
  wipe?: "right" | "left" | "down" | "diag";
  bones?: Bones;
  /** The photograph behind a poster heading. */
  photo?: { src: string; position?: string };
  /** A photograph laid into the band's ground on one side, fading into it. */
  backdrop?: { src: string; position?: string };
  /** Children carry their own container. */
  bare?: boolean;
  children?: ReactNode;
}) {
  const poster = layout === "poster" && photo;
  const head = title ? (
    poster ? (
      <header className={s.poster}>
        <div className={s.posterArt}>
          <Image src={photo.src} alt="" fill sizes="100vw" loading="lazy" style={{ objectPosition: photo.position ?? "50% 50%" }} />
        </div>
        <div className={`${s.wrap} ${s.posterText}`}>
          <Heading id={id} index={index} eyebrow={eyebrow} title={title} lede={lede} layout="stepped" />
        </div>
      </header>
    ) : (
      <div className={s.wrap}>
        <header className={s.head} data-layout={layout}>
          <Heading id={id} index={index} eyebrow={eyebrow} title={title} lede={lede} layout={layout} />
        </header>
      </div>
    )
  ) : null;

  return (
    <section id={id} className={s.band} data-tone={tone} data-sk={wipe} data-band aria-labelledby={title ? `${id}-title` : undefined}>
      {backdrop ? (
        <div className={s.backdrop} aria-hidden="true">
          <div>
            <Image src={backdrop.src} alt="" fill sizes="(max-width: 899px) 100vw, 70vw" loading="lazy" style={{ objectPosition: backdrop.position ?? "50% 50%" }} />
          </div>
        </div>
      ) : null}
      <div className={s.shipped}>
        {head}
        {bare ? children : <div className={`${s.wrap} ${s.body}`}>{children}</div>}
      </div>
      <div className={`${s.sketch} ${s.paper}`} aria-hidden="true">
        <div className={s.wrap} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          {title ? (
            <div className={s.head} data-layout={poster ? "stepped" : layout}>
              <Heading id={id} index={index} eyebrow={eyebrow} title={title} lede={lede} layout={poster ? "stepped" : layout} sketch />
            </div>
          ) : null}
          <div className={s.bones}>
            {bones.map(([cols, rows, label], i) => (
              <div key={i} className={s.bone} style={{ gridColumn: `span ${cols}`, gridRow: `span ${rows}` }}>
                <span>{label ?? `${String(i + 1).padStart(2, "0")} · placeholder`}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={s.seam} aria-hidden="true">
        <b>Shipped</b>
      </div>
    </section>
  );
}

export { s as shell };
