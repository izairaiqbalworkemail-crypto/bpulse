"use client";

import { useEffect, useRef, useState } from "react";

// A hidden tab or offscreen instrument should never run a clock.
export function useExhibit<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const [motion, setMotion] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    const sync = () => {
      setVisible(inView && !document.hidden);
      setMotion(!preference.matches);
    };
    if (!("IntersectionObserver" in window)) {
      inView = true;
      sync();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.22;
      sync();
    }, { threshold: [0, 0.22] });
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    preference.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      preference.removeEventListener("change", sync);
    };
  }, []);
  return { ref, visible, motion };
}
