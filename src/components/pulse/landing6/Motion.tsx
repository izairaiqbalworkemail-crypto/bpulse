"use client";

import { useEffect } from "react";

/**
 * The page's one scroll driver. For every band on screen it writes --p (how
 * far the band has entered: 0 as its top meets the bottom of the window, 1 at
 * a quarter from the top) and --q (how far it has passed through, 0 to 1).
 * CSS does the rest with transform and clip-path. Under reduced motion, or
 * without scripts, nothing is written and every band shows its finished state.
 */
export function Motion() {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>("[data-l6]");
    if (!page || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bands = Array.from(page.querySelectorAll<HTMLElement>("[data-band]"));
    let frame = 0;
    const best = new WeakMap<HTMLElement, number>();
    const last = new WeakMap<HTMLElement, string>();
    const write = (band: HTMLElement, p: number, q: number) => {
      /* Once shipped, a band stays shipped: --p only ever rises. */
      const high = Math.max(best.get(band) ?? 0, p);
      best.set(band, high);
      const key = `${high.toFixed(3)}|${q.toFixed(3)}`;
      if (last.get(band) === key) return;
      last.set(band, key);
      band.style.setProperty("--p", high.toFixed(3));
      band.style.setProperty("--q", q.toFixed(3));
    };

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      for (const band of bands) {
        const rect = band.getBoundingClientRect();
        if (rect.top > vh + 200) write(band, 0, 0);
        else if (rect.bottom < -200) write(band, 1, 1);
        else write(band, Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.75))), Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height))));
      }
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    page.dataset.motion = "on";
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      delete page.dataset.motion;
    };
  }, []);
  return null;
}
