"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { ProductView } from "@/content/products";
import ui from "./studio.module.css";

type Study = {
  slug: string;
  name: string;
  href: string;
  image: ProductView;
  mark: ReactNode;
  detail: string;
};

export function ProductStudy({ studies }: { studies: Study[] }) {
  const [selected, select] = useState(0);
  const study = studies[selected];
  return (
    <div className={ui.study}>
      <div className={ui.choices} role="group" aria-label="Choose a product">
        {studies.map(({ name, mark, slug }, index) => (
          <button
            key={slug}
            type="button"
            aria-pressed={index === selected}
            aria-controls="studio-product"
            onClick={() => select(index)}
          >
            {mark}
            {name}
          </button>
        ))}
      </div>
      <div className={ui.decision} aria-live="polite">
        <p>{study.detail}</p>
        <Link className={ui.textLink} href={study.href}>
          Explore {study.name} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div id="studio-product" data-study={study.slug} className={ui.screen}>
        <Link key={study.slug} href={study.href} aria-label={`See ${study.name} in detail`}>
          <Image
            alt={study.image.alt}
            src={study.image.src}
            width={1440}
            height={900}
            sizes="(max-width: 820px) 86vw, (max-width: 1380px) 52vw, 700px"
          />
        </Link>
      </div>
    </div>
  );
}
