"use client";

import { useState, type ReactNode } from "react";
import s from "./d.module.css";

/**
 * The layer switch. Every layer is rendered on the server; choosing one only
 * hides the others, so the whole stack is there without JavaScript.
 */
export function StackSwitch({
  layers,
}: {
  layers: { id: string; label: string; node: ReactNode }[];
}) {
  const [pick, setPick] = useState<string | null>(null);
  const tab = (id: string | null, label: string) => (
    <button
      key={label}
      type="button"
      aria-pressed={pick === id}
      onClick={() => setPick(id)}
    >
      {label}
    </button>
  );
  return (
    <>
      <div className={s.tabs} role="group" aria-label="Show one layer">
        {tab(null, "All layers")}
        {layers.map((layer) => tab(layer.id, layer.label))}
      </div>
      <div className={s.layers}>
        {layers.map((layer) => (
          <div key={layer.id} hidden={pick !== null && pick !== layer.id}>
            {layer.node}
          </div>
        ))}
      </div>
    </>
  );
}
