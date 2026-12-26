"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import shell from "../shell.module.css";
import { k } from "./kit";
import s from "./Work.module.css";

export type Slide = {
  id: string;
  name: string;
  href: string;
  problem: string;
  approach: string;
  industry: string;
  status: string;
  chips: string[];
  needs: string[];
  /** The study's editorial photograph, or null for a drawn cover. */
  image: string | null;
};

/**
 * The work gallery. The server renders a row that scrolls sideways on its own
 * (touch, wheel, keyboard), so it works without scripts. On a wide screen with
 * motion allowed, the row is held in view and page scroll moves it instead;
 * the section is exactly as tall as that travel, so it releases by itself.
 * Each image opens out of its plotted placeholder as it comes in from the right.
 */
export function Gallery({
  slides,
  filters,
  link,
}: {
  slides: Slide[];
  filters: { id: string; label: string }[];
  link: { label: string; href: string };
}) {
  const [filter, setFilter] = useState("all");
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const shown = slides.filter((slide) => filter === "all" || slide.needs.includes(filter));

  useEffect(() => {
    const node = root.current;
    const row = track.current;
    if (!node || !row) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wide = window.matchMedia("(min-width: 900px) and (min-height: 620px)");
    let frame = 0;
    let travel = 0;
    let pinned = false;

    const items = () => Array.from(row.children) as HTMLElement[];
    const paint = () => {
      frame = 0;
      const vw = window.innerWidth;
      if (pinned) {
        const rect = node.getBoundingClientRect();
        const span = rect.height - window.innerHeight;
        const t = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
        row.style.transform = `translate3d(${(-t * travel).toFixed(1)}px,0,0)`;
        node.style.setProperty("--t", t.toFixed(4));
      }
      /* How far each image still is from the middle of the window: 0 centred, 1 a window away. */
      for (const item of items()) {
        const box = item.getBoundingClientRect();
        const x = (box.left + box.width / 2 - vw / 2) / vw;
        item.style.setProperty("--x", Math.max(-1, Math.min(1, x)).toFixed(3));
      }
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const measure = () => {
      pinned = wide.matches;
      if (pinned) {
        node.dataset.pin = "";
        row.style.transform = "translate3d(0,0,0)";
        travel = Math.max(0, row.scrollWidth - row.clientWidth);
        node.style.height = travel > 40 ? `calc(100vh + ${Math.round(travel * 0.8)}px)` : "";
        if (travel <= 40) {
          delete node.dataset.pin;
          pinned = false;
        }
      } else {
        delete node.dataset.pin;
        node.style.height = "";
        row.style.transform = "";
      }
      request();
    };
    measure();
    node.dataset.live = "";
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", measure);
    row.addEventListener("scroll", request, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", measure);
      row.removeEventListener("scroll", request);
      delete node.dataset.pin;
      delete node.dataset.live;
      node.style.height = "";
      row.style.transform = "";
    };
  }, [filter]);

  return (
    <div ref={root} className={s.root}>
      <div className={s.hold}>
        <div className={`${shell.wrap} ${s.bar}`}>
          <fieldset className={s.filters}>
            <legend className={k.sr}>Filter the work by what you need</legend>
            {filters.map((item) => (
              <label key={item.id} className={s.filter}>
                <input className={k.sr} type="radio" name="l6-work" value={item.id} checked={filter === item.id} onChange={() => setFilter(item.id)} />
                {item.label}
              </label>
            ))}
          </fieldset>
          <a href="#people" className={s.skip}>
            Skip the gallery
          </a>
          <p className={s.count} aria-live="polite">
            <b>{String(shown.length).padStart(2, "0")}</b> engineering studies
            <span aria-hidden="true">
              <i />
            </span>
          </p>
        </div>

        <ol ref={track} className={s.track} tabIndex={0} aria-label="Selected engineering studies">
          {slides.map((slide, index) => {
            const visible = shown.includes(slide);
            const place = shown.indexOf(slide);
            return (
              <li key={slide.id} className={s.slide} hidden={!visible} data-art={slide.image ? "photo" : index % 2 ? "mint" : "coral"}>
                <Link href={slide.href} className={s.card}>
                  <span className={s.plot} aria-hidden="true">
                    <span>Image · {slide.industry}</span>
                  </span>
                  <span className={s.art}>
                    {slide.image ? (
                      <span className={s.img}>
                        <Image src={slide.image} alt="" fill sizes="(max-width: 899px) 86vw, 64vw" loading="lazy" />
                      </span>
                    ) : (
                      <span className={s.drawn} aria-hidden="true">
                        <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">
                          {Array.from({ length: 9 }, (_, i) => (
                            <circle key={i} cx="470" cy="120" r={40 + i * 46} />
                          ))}
                        </svg>
                        <b>{slide.industry}</b>
                      </span>
                    )}
                    <span className={s.veil} />
                    <span className={s.top}>
                      <span className={s.status}>{slide.status}</span>
                      <span className={s.where}>
                        {slide.industry} · {slide.name}
                      </span>
                      <span className={s.num}>
                        {String(place + 1).padStart(2, "0")}
                        <small>/{String(shown.length).padStart(2, "0")}</small>
                      </span>
                    </span>
                    <span className={s.text}>
                      <span className={s.problem}>{slide.problem}</span>
                      <span className={s.approach}>
                        <small>Approach</small>
                        {slide.approach}
                      </span>
                      <span className={s.chips}>
                        {slide.chips.map((chip) => (
                          <span key={chip}>{chip}</span>
                        ))}
                        <span className={s.go}>
                          Read the study
                          <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M3 8h10M9 4l4 4-4 4" />
                          </svg>
                        </span>
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          <li className={s.last}>
            <Link href={link.href} className={s.allLink}>
              <span>{link.label}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
          </li>
        </ol>
      </div>
    </div>
  );
}
