"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import ui from "./studio.module.css";

/** Touch scrolling, the controls and keyboard focus all use one native scroll position. */
export function Directory({ children }: { children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState("start");

  useEffect(() => {
    const el = list.current!;
    const update = () => {
      const end = el.scrollWidth - el.clientWidth;
      setEdge(end < 1 ? "both" : el.scrollLeft <= 1 ? "start" : el.scrollLeft >= end - 1 ? "end" : "");
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  function move(direction: number) {
    const el = list.current!;
    const items = el.querySelectorAll("li");
    if (items.length < 2) return;
    const width = items[1].offsetLeft - items[0].offsetLeft;
    el.scrollBy({ left: direction * width * Math.max(1, Math.round(el.clientWidth / width)) });
  }

  return (
    <>
      <div className={ui.controls} hidden={edge === "both"}>
        {[-1, 1].map((direction) => (
          <button
            key={direction}
            aria-label={direction === -1 ? "Previous profiles" : "Next profiles"}
            type="button"
            disabled={edge === (direction === -1 ? "start" : "end")}
            onClick={() => move(direction)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2 10h16m-7-7 7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
      <ul className={ui.directory} ref={list}>
        {children}
      </ul>
    </>
  );
}
