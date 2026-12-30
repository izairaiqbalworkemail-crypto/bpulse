"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Product } from "@/content/products";
import { SymbolIcon as Icon } from "./SymbolIcon";
import s from "./screens.module.css";

export function Screens({
  name,
  views,
  mobile,
  checkedOn,
}: Pick<Product, "name" | "views" | "mobile"> & { checkedOn: string }) {
  const shots = [...views, { ...mobile, id: "mobile", label: "Mobile" }];
  const [index, setIndex] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const shot = shots[index];
  function move(by: number) {
    setIndex((i) => (i + by + shots.length) % shots.length);
  }
  return (
    <>
      <p className={s.note}>Public site captured {checkedOn}. Select any image for a closer look.</p>
      <div className={s.shots} data-count={views.length}>
        {shots.map((image, i) => (
          <a
            key={image.id}
            href={image.src}
            aria-haspopup="dialog"
            onClick={(event) => {
              if (event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
              event.preventDefault();
              setIndex(i);
              viewer.current?.showModal();
            }}
          >
            <Image
              unoptimized
              src={image.src}
              alt={image.alt}
              width={image.id === "mobile" ? 780 : 1440}
              height={image.id === "mobile" ? 1688 : 900}
            />
            <span>
              {image.label} <Icon name="expand" />
            </span>
          </a>
        ))}
      </div>
      <dialog
        ref={viewer}
        aria-label={`${name} screenshots`}
        className={s.viewer}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) viewer.current?.close();
        }}
      >
        <div>
          <header>
            <span aria-live="polite">
              {shot.label} · {index + 1} / {shots.length}
            </span>
            <button type="button" aria-label="Previous screenshot" onClick={() => move(-1)}>
              <Icon name="left" />
            </button>
            <button type="button" aria-label="Next screenshot" onClick={() => move(1)}>
              <Icon name="right" />
            </button>
            <button type="button" aria-label="Close" onClick={() => viewer.current?.close()}>
              <Icon name="close" />
            </button>
          </header>
          <a href={shot.src} target="_blank" rel="noopener noreferrer">
            <Image unoptimized width={1440} height={900} src={shot.src} alt={shot.alt} />
            Open full size <Icon name="out" />
          </a>
        </div>
      </dialog>
    </>
  );
}
