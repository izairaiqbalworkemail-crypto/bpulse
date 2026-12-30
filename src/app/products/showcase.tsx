"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ProductLink } from "@/components/analytics/ProductLink";
import type { Product, ProductCta, ProductView } from "@/content/products";
import s from "./products.module.css";

type Item = Product["spotlight"] & {
  name: string;
  slug: string;
  available: boolean;
  release: string;
  cta: ProductCta;
  mark: ReactNode;
  details: ReactNode;
  views: ProductView[];
};

const paths = {
  next: "M4 12h16m-7-7 7 7-7 7",
  previous: "M20 12H4m7-7-7 7 7 7",
  visit: "M5 19 19 5M6 5h13v13",
  expand: "M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6",
  close: "M5 5l14 14M5 19 19 5",
  plus: "M12 4v16M4 12h16",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const number = (n: number) => String(n).padStart(2, "0");

export function Showcase({
  items,
  checkedOn,
}: {
  items: Item[];
  checkedOn: string;
}) {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"details" | "gallery">("details");
  const [view, setView] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = items[index];
  const shot = current.views[view];

  useEffect(() => {
    // The site shell consumes hashes matching DOM IDs for scrolling.
    // Keep product hashes separate so shared links retain the selection.
    function readHash() {
      const next = items.findIndex(
        (item) => item.slug === location.hash.slice(1)
      );
      setIndex(Math.max(0, next));
      setView(0);
      dialog.current?.close();
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [items]);

  function select(position: number) {
    const next = (position + items.length) % items.length;
    setIndex(next);
    setView(0);
    window.history.replaceState(null, "", `#${items[next].slug}`);
  }

  function open(mode: "details" | "gallery") {
    setMode(mode);
    setView(0);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  return (
    <section className={s.showcase} aria-labelledby="products-heading">
      <header className={s.heading}>
        <h1 id="products-heading">
          Our products<span>.</span>
        </h1>
        <div className={s.controls}>
          <span className={s.count}>
            {number(index + 1)} <span>/ {number(items.length)}</span>
          </span>
          <button
            type="button"
            aria-label="Previous product"
            onClick={() => select(index - 1)}
          >
            <Icon name="previous" />
          </button>
          <button
            type="button"
            aria-label="Next product"
            onClick={() => select(index + 1)}
          >
            <Icon name="next" />
          </button>
        </div>
      </header>
      <div aria-live="polite">
        {items.map((item, i) => (
          <article
            key={item.slug}
            data-tone={item.slug}
            data-active={i === index}
            className={s.slide}
            aria-labelledby={`${item.slug}-heading`}
          >
            <div className={s.copy}>
              <p className={s.release} data-available={item.available}>
                {item.release}
              </p>
              <h2 id={`${item.slug}-heading`}>{item.name}</h2>
              <p className={s.headline}>{item.headline}</p>
              <p className={s.summary}>{item.summary}</p>
              <div className={s.actions}>
                {item.cta.external ? (
                  <ProductLink className={s.visit} href={item.cta.href}>
                    {item.cta.label} <Icon name="visit" />
                  </ProductLink>
                ) : (
                  <Link className={s.visit} href={item.cta.href}>
                    {item.cta.label}
                  </Link>
                )}
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => open("details")}
                >
                  Details <Icon name="plus" />
                </button>
                <noscript>
                  <a href={`/products/${item.slug}`}>Details</a>
                </noscript>
              </div>
            </div>
            <a
              href={item.views[0].src}
              className={s.preview}
              aria-haspopup="dialog"
              aria-label={`Enlarge ${item.name} screenshots`}
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                open("gallery");
              }}
            >
              <span className={s.laptop}>
                <Image
                  src={item.views[0].src}
                  alt={item.views[0].alt}
                  width={1440}
                  height={900}
                  unoptimized
                  loading={i === 0 ? "eager" : "lazy"}
                />
              </span>
              <span className={s.expand}>
                <Icon name="expand" />
              </span>
            </a>
          </article>
        ))}
      </div>
      <div className={s.choices} role="group" aria-label="Choose a product">
        {items.map((item, i) => (
          <button
            key={item.slug}
            type="button"
            aria-pressed={i === index}
            onClick={() => select(i)}
          >
            {item.mark}
            <span>
              {item.name}
              <small>{item.category}</small>
            </span>
          </button>
        ))}
      </div>
      <noscript>
        <style>{`.${s.slide}[data-active]{display:grid!important;margin-top:16px} .${s.controls},.${s.choices},.${s.actions} button,.${s.expand}{display:none}`}</style>
      </noscript>
      <dialog
        className={s.dialog}
        data-gallery={mode === "gallery"}
        ref={dialog}
        aria-labelledby="dialog-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (mode !== "gallery") return;
          const count = current.views.length;
          if (event.key === "ArrowRight") setView((view + 1) % count);
          if (event.key === "ArrowLeft") setView((view + count - 1) % count);
        }}
      >
        <div>
          <header>
            {current.mark}
            <h2 id="dialog-title">
              {current.name} {mode === "details" ? "details" : "screenshots"}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
          </header>
          {items.map((item, i) => (
            <div key={item.slug} hidden={mode !== "details" || i !== index}>
              {item.details}
            </div>
          ))}
          {mode === "gallery" && (
            <figure className={s.gallery}>
              <div role="group" aria-label="Choose screenshot">
                {current.views.map((image, i) => (
                  <button
                    type="button"
                    key={image.id}
                    aria-pressed={i === view}
                    onClick={() => setView(i)}
                  >
                    {image.label}
                  </button>
                ))}
              </div>
              <a
                href={shot.src}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${shot.label} screenshot at full size`}
              >
                <Image
                  unoptimized
                  src={shot.src}
                  alt={shot.alt}
                  width={1440}
                  height={900}
                />
              </a>
              <figcaption>
                Captured {checkedOn} · Open image for full size
              </figcaption>
            </figure>
          )}
        </div>
      </dialog>
    </section>
  );
}
