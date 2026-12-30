"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import s from "./landing.module.css";

/** Native scrolling and snap points work with a trackpad, touch, or the two page buttons. */
export function StudyRail({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const list = rail.current!;
    const update = () => {
      const start = list.scrollLeft < 2;
      const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
      setEdge((old) => (old.start === start && old.end === end ? old : { start, end }));
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", update);
    };
  }, []);

  function move(direction: number) {
    const list = rail.current!;
    const second = list.children[1] as HTMLElement | undefined;
    if (!second) return;
    const step = second.offsetLeft;
    const visible = Math.max(1, Math.round(list.clientWidth / step));
    list.scrollBy({ left: direction * visible * step });
  }

  return (
    <div className={s.rail}>
      <div className={s.arrows}>
        <button
          type="button"
          aria-label="Previous studies"
          aria-controls="studies"
          disabled={edge.start}
          onClick={() => move(-1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 12H3m8-8-8 8 8 8" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Next studies"
          aria-controls="studies"
          disabled={edge.end}
          onClick={() => move(1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12h18m-8-8 8 8-8 8" />
          </svg>
        </button>
      </div>
      <ul className={s.shelf} id="studies" ref={rail}>
        {children}
      </ul>
    </div>
  );
}
