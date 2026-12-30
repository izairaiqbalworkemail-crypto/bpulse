"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProductMark } from "../products/identity";
import { ProductArt } from "./ProductArt";
import s from "./reel.module.css";

type Film = {
  slug: string;
  name: string;
  job: string;
  href: string;
  steps: string[];
  summary: string;
  release: string;
};

/** Visitors select a product. Pause its motion whenever the player leaves the viewport. */
export function ProductReel({ films }: { films: Film[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);
  const screen = useRef<HTMLDivElement>(null);
  const film = films[index];

  useEffect(() => {
    if (!screen.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setLive(entry.intersectionRatio >= 0.25), {
      threshold: 0.25,
    });
    observer.observe(screen.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className={s.products} role="group" aria-label="Select a product workflow">
        <Link href="/products" className={s.all}>
          All products
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M3 13 13 3M3 3h10v10" />
          </svg>
        </Link>
        {films.map(({ slug, name }, i) => (
          <button
            type="button"
            key={slug}
            className={s.product}
            data-product={slug}
            aria-pressed={i === index}
            aria-controls="product-feature"
            onClick={() => setIndex(i)}
          >
            <ProductMark slug={slug} className={s.mark} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <div className={s.main} id="product-feature">
        <div key={film.slug} className={s.intro}>
          <p className={s.release}>{film.release}</p>
          <h3>{film.job}</h3>
          <p className={s.summary}>{film.summary}</p>
          <Link href={film.href} className={s.visit}>
            Explore {film.name} <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div
          className={s.stage}
          ref={screen}
          aria-label="Product workflows"
          role="group"
          data-paused={paused || !live || undefined}
          data-film={film.slug}
        >
          <div className={s.credit}>
            <Link href={film.href}>
              {film.name}
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M3 13 13 3M3 3h10v10" />
              </svg>
            </Link>
            <button
              type="button"
              className={s.pause}
              aria-label={paused ? "Play product animation" : "Pause product animation"}
              onClick={() => setPaused(!paused)}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d={paused ? "M5 3L17 10 5 17Z" : "M5 4H8V16H5ZM12 4H15V16H12Z"} />
              </svg>
            </button>
          </div>
          <div className={s.film} key={film.slug}>
            <div className={s.art}>
              <ProductArt slug={film.slug} />
            </div>
            <ol className={s.workflow} aria-label={film.job}>
              {film.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </>
  );
}
