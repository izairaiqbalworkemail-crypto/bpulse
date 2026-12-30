"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { cleanupTools } from "@/content/cleanup-tools";
import { Icon } from "./Icon";
import s from "./tool-rail.module.css";

export function ToolMark({ src, size }: { src: string; size: number }) {
  if (src === "bolt") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 26" aria-hidden="true">
        <path fill="var(--bp-blue)" d="M15 0 2 15h8L8 26 22 10h-9z" />
      </svg>
    );
  }
  if (!src) return <Icon name="maintain" size={size} />;
  const file = src === "base44" ? src + ".png" : src + ".svg";
  return <Image src={"/brands/" + file} width={size} height={size} unoptimized alt="" />;
}

export function ToolRail() {
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  return (
    <div className={s.rail} data-expanded={expanded}>
      <button
        type="button"
        className={s.all}
        aria-controls={id}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Show less" : "All " + cleanupTools.length + " tools"}
        <Icon name="plus" size={16} />
      </button>
      <div className={s.window} id={id}>
        <div className={s.track}>
          {[false, true].map((duplicate) => (
            <ul
              key={String(duplicate)}
              aria-label="AI development tools"
              aria-hidden={duplicate || undefined}
            >
              {cleanupTools.map(({ name, src }) => (
                <li key={name} data-logo={src}>
                  <ToolMark src={src} size={30} />
                  <span className={src === "v0" ? "bp-sr" : undefined}>{name}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
