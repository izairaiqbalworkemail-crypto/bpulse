"use client";

import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import styles from "./DeliveryImage.module.css";

export function DeliveryImage({
  src,
  title,
  className,
  children,
}: {
  src: string;
  title: string;
  className: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useId();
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
        aria-label={"View full size · " + title}
        onClick={() => {
          setFailed(false);
          setZoom(false);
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
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.toolbar}>
          <h2 id={heading}>{title}</h2>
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
                src={src}
                alt={title}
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
