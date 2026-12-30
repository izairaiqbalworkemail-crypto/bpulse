"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { ProductFeature, ProductView } from "@/content/products";
import { ProductLink } from "@/components/analytics/ProductLink";
import c from "./stage.module.css";

/**
 * A product's live site, shown as it is: real captures inside a browser frame
 * and a phone drawn in code. The tabs switch the capture; the frame leans a
 * few degrees toward the pointer. Without JavaScript the first capture shows.
 */
export function ProductStage({
  host,
  href,
  views,
  mobile,
  checkedOn,
  caption = "The live site",
}: Readonly<{
  host: string;
  href: string;
  views: readonly ProductView[];
  mobile: { src: string; alt: string };
  checkedOn: string;
  caption?: string;
}>) {
  const [on, setOn] = useState(0);
  const scene = useRef<HTMLDivElement>(null);

  function lean(event: PointerEvent<HTMLDivElement>) {
    const el = scene.current;
    if (!el || event.pointerType !== "mouse") return;
    const box = el.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 7).toFixed(2)}deg`);
    el.style.setProperty("--px", `${(-x * 14).toFixed(1)}px`);
    el.style.setProperty("--py", `${(-y * 10).toFixed(1)}px`);
  }

  function settle() {
    const el = scene.current;
    if (!el) return;
    for (const name of ["--rx", "--ry", "--px", "--py"]) el.style.removeProperty(name);
  }

  return (
    <div className={c.stage}>
      <p className={c.top}>
        <span>{caption}</span>
        <span className={c.stamp}>Real screenshots · {checkedOn}</span>
      </p>

      <div ref={scene} className={c.scene} onPointerMove={lean} onPointerLeave={settle}>
        <div className={c.browser}>
          <div className={c.bar}>
            <span className={c.dots} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <ProductLink className={c.url} href={href}>
              {host}
            </ProductLink>
          </div>
          <div className={c.shots}>
            {views.map((view, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={view.id}
                src={view.src}
                alt={view.alt}
                width={1440}
                height={900}
                loading={index === 0 ? "eager" : "lazy"}
                data-on={index === on ? "" : undefined}
                aria-hidden={index === on ? undefined : true}
              />
            ))}
          </div>
        </div>
        <div className={c.phone}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mobile.src} alt={mobile.alt} width={780} height={1688} loading="lazy" />
        </div>
      </div>

      <div className={c.tabs} role="group" aria-label="Choose a view of the live site">
        {views.map((view, index) => (
          <button
            key={view.id}
            type="button"
            className={c.tab}
            aria-pressed={index === on}
            onClick={() => setOn(index)}
          >
            <b>{index + 1}</b>
            {view.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Real features as tiles: four showing, the rest behind one control. */
export function FeatureTiles({
  title,
  features,
}: Readonly<{ title: string; features: readonly ProductFeature[] }>) {
  const tile = (feature: ProductFeature, index: number) => (
    <li key={feature.name} className={c.tile}>
      <span className={c.num}>{String(index + 1).padStart(2, "0")}</span>
      <b>{feature.name}</b>
      <span>{feature.line}</span>
      {feature.tag ? <em>{feature.tag}</em> : null}
    </li>
  );
  const rest = features.slice(4);
  return (
    <section className={c.features}>
      <h3>{title}</h3>
      <ul className={c.tiles}>{features.slice(0, 4).map(tile)}</ul>
      {rest.length > 0 ? (
        <details className={c.more}>
          <summary>Show all {features.length}</summary>
          <ul className={c.tiles}>{rest.map((feature, index) => tile(feature, index + 4))}</ul>
        </details>
      ) : null}
    </section>
  );
}
