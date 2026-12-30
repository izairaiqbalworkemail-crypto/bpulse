"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSeen } from "../landing6/b/useSeen";

/** One entrance per block. Only repeating animations track visibility after entry. */
export function Seen({
  children,
  className,
  as: Tag = "div",
  id,
  labelledBy,
  loop,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "header" | "li";
  id?: string;
  labelledBy?: string;
  loop?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const seen = useSeen(ref);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!loop || !node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, [loop]);

  const Element = Tag as "div";
  return (
    <Element
      ref={ref as React.RefObject<HTMLDivElement>}
      id={id}
      aria-labelledby={labelledBy}
      className={className}
      data-seen={seen}
      data-live={live ? "1" : undefined}
    >
      {children}
    </Element>
  );
}
