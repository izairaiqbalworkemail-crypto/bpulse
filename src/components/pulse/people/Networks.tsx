"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import type { Guide } from "./guide";

export function Networks({ guide: g }: { guide: Guide }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [network, setNetwork] = useState("");
  return (
    <div className="pf-networks">
      {g.email ? (
        <a href={`mailto:${g.email}`}>
          <span className="pf-badge" aria-hidden data-network="Email">
            @
          </span>
          {g.email}
        </a>
      ) : (
        <Link href="/contact">
          <span className="pf-badge" aria-hidden data-network="Email">
            @
          </span>
          Email
        </Link>
      )}
      {[
        "LinkedIn",
        "Upwork",
        ...(g.links.some((l) => l.label === "GitHub") ? ["GitHub"] : []),
      ].map((label) => {
        const live = g.links.find((l) => l.label === label);
        const icon = (
          <span className="pf-badge" aria-hidden data-network={label}>
            {label === "LinkedIn" ? "in" : label === "Upwork" ? "up" : "GH"}
          </span>
        );
        return live ? (
          <a
            key={label}
            href={live.url}
            target="_blank"
            rel="noopener noreferrer me"
          >
            {icon}
            {label} ↗
          </a>
        ) : (
          <button
            key={label}
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              setNetwork(label);
              modal.current?.showModal();
            }}
          >
            {icon}
            {label} <small>Preview</small>
          </button>
        );
      })}
      <dialog
        className="pf-dialog"
        ref={modal}
        aria-labelledby="pf-dialog-title"
      >
        <div>
          <form method="dialog">
            <button aria-label="Close preview">×</button>
          </form>
          <p className="bp-label">{network} · Local preview</p>
          <h2 id="pf-dialog-title">{g.name}</h2>
          <p>{g.bio}</p>
          <div className="bp-chips">
            {(network === "Upwork" ? g.stack : g.focus).map((t) => (
              <span className="bp-chip" key={t}>
                {t}
              </span>
            ))}
          </div>
          <p>
            This preview uses the studio portfolio. The public {network} link is
            pending.
          </p>
          <Link className="bp-link" href={"/contact?person=" + g.id}>
            Ask for an introduction
          </Link>
        </div>
      </dialog>
    </div>
  );
}
