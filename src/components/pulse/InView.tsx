"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Marks its element once it has entered the viewport. The motion itself lives
 * in the stylesheet (`.bp-in` and the variants below it), so every reveal on
 * the page shares one ease and one rhythm.
 *
 *   rise  — text and blocks lift 28px into place
 *   mask  — images open from their top edge, and settle from a slight scale
 *   draw  — hairlines draw left to right
 */
export function InView({
  children,
  as: Tag = "div",
  kind = "rise",
  delay = 0,
  className,
  id,
}: {
  children?: ReactNode;
  as?: "div" | "li" | "section" | "article" | "figure" | "header" | "p";
  kind?: "rise" | "mask" | "draw";
  delay?: number;
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const classes = ["bp-in", `bp-in-${kind}`, seen ? "is-in" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  const style = delay ? ({ "--bp-delay": `${delay}ms` } as CSSProperties) : undefined;
  const Element = Tag as "div";

  return (
    <Element ref={ref as React.Ref<HTMLDivElement>} id={id} className={classes} style={style}>
      {kind === "mask" ? <span className="bp-mask">{children}</span> : children}
    </Element>
  );
}
