"use client";
import { useState } from "react";
import { Action } from "./Action";
export function Batch({
  rows,
  owners,
}: {
  rows: { id: string; name: string }[];
  owners: string[];
}) {
  const [selected, select] = useState<string[]>([]);
  return (
    <details>
      <summary>Assign several candidates</summary>
      {rows.map((r) => (
        <label key={r.id}>
          <input
            type="checkbox"
            checked={selected.includes(r.id)}
            onChange={(e) =>
              select(
                e.target.checked
                  ? [...selected, r.id]
                  : selected.filter((v) => v !== r.id)
              )
            }
          />{" "}
          {r.name}
        </label>
      ))}
      {!!selected.length && (
        <Action
          key={selected.join()}
          id={selected.join()}
          action="assign"
          endpoint="admin/manage"
          label={"Assign " + selected.length + " selected"}
          confirm
        >
          <p>
            {rows
              .filter((r) => selected.includes(r.id))
              .map((r) => r.name)
              .join(", ")}
          </p>
          <label>
            Recruiter
            <select name="assignee">
              {owners.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </Action>
      )}
    </details>
  );
}
