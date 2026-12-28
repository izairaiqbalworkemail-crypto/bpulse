"use client";

import { useState } from "react";
import styles from "@/app/admin/admin.module.css";

type Person = { name: string; role: string; responsibility: string | null };
export function ProjectEngineers({ roster, selected }: { roster: string[]; selected: Person[] }) {
  const [count, setCount] = useState(Math.max(1, selected.length));
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const current = selected[i];
        return (
          <fieldset key={i} className={styles.formGridFull} style={{ minWidth: 0 }}>
            <legend className={styles.fieldLabel}>Assignment {i + 1}</legend>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor={`e-name-${i}`} className={styles.fieldLabel}>
                  Engineer
                </label>
                <select
                  className={styles.input}
                  id={`e-name-${i}`}
                  name="engineer"
                  defaultValue={current?.name || ""}
                >
                  <option value="">Unassigned</option>
                  {current && !roster.includes(current.name) && <option>{current.name}</option>}
                  {roster.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor={`e-role-${i}`} className={styles.fieldLabel}>
                  Project role
                </label>
                <input
                  className={styles.input}
                  id={`e-role-${i}`}
                  name="role"
                  maxLength={80}
                  defaultValue={current?.role || "Engineer"}
                />
              </div>
              <div className={`${styles.field} ${styles.formGridFull}`}>
                <label htmlFor={`e-duty-${i}`} className={styles.fieldLabel}>
                  Responsibility
                </label>
                <input
                  className={styles.input}
                  id={`e-duty-${i}`}
                  name="responsibility"
                  maxLength={180}
                  defaultValue={current?.responsibility || ""}
                />
              </div>
            </div>
          </fieldset>
        );
      })}
      {count < 8 && (
        <button type="button" className={styles.buttonQuiet} onClick={() => setCount(count + 1)}>
          Add engineer
        </button>
      )}
    </>
  );
}
