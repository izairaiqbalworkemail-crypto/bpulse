"use client";

import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import styles from "./DeliveryImage.module.css";

export function DeliveryImage({
  src,
  title,
  className,
  caption,
  gallery = [],
  children,
}: {
  src: string;
  title: string;
  className: string;
  caption?: string;
  gallery?: { src: string; title: string }[];
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useId();
  const [index, setIndex] = useState(0);
  const image = gallery[index] ?? { src, title };
  function move(delta: number) {
    setFailed(false);
    setZoom(false);
    setIndex((index + delta + gallery.length) % gallery.length);
  }
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(false);

  return (
    <>
      <button
        type="button"
        className={className}
        ref={trigger}
        aria-haspopup="dialog"
        aria-label={caption ? undefined : "View full size · " + title}
        onClick={() => {
          setFailed(false);
          setZoom(false);
          setIndex(0);
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-labelledby={heading}
        onKeyDown={(event) => {
          if (gallery.length < 2 || zoom) return;
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.toolbar}>
          <h2 id={heading} aria-live="polite">
            {image.title}
          </h2>
          {gallery.length > 1 && (
            <>
              <button onClick={() => move(-1)} aria-label="Previous screenshot">
                ←
              </button>
              <span>
                {index + 1} / {gallery.length}
              </span>
              <button onClick={() => move(1)} aria-label="Next screenshot">
                →
              </button>
            </>
          )}
          {!failed && (
            <button type="button" onClick={() => setZoom(!zoom)}>
              {zoom ? "Fit image" : "Zoom in"}
            </button>
          )}
          <button type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <div
          className={styles.canvas}
          data-zoom={zoom}
          tabIndex={zoom ? 0 : undefined}
          role="region"
          aria-label="Delivery image"
        >
          {failed ? (
            <p role="alert">
              This image is unavailable. Close the viewer and refresh the page.
            </p>
          ) : (
            open && (
              <Image
                src={image.src}
                alt={image.title}
                width={1600}
                height={1000}
                loading="eager"
                unoptimized
                onError={() => setFailed(true)}
              />
            )
          )}
        </div>
      </dialog>
    </>
  );
}
