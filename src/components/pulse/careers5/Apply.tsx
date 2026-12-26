"use client";

import { createContext, useContext, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { Role } from "./data";
import s from "./c5.module.css";

/*
  The application, unchanged in what it collects and where it goes: the same
  five values, the same two checks and messages, the same POST to
  /api/careers/apply as the live JobsBoard. Success is shown only when the
  request returned ok with an id and a status token.
*/

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Choice = createContext<{ roleId: string; setRoleId: (id: string) => void } | null>(null);

/** Shares the chosen role between the roles list and the form. */
export function RoleChoice({ initial, children }: { initial: string; children: ReactNode }) {
  const [roleId, setRoleId] = useState(initial);
  const value = useMemo(() => ({ roleId, setRoleId }), [roleId]);
  return <Choice.Provider value={value}>{children}</Choice.Provider>;
}

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

const statusWord: Record<string, string> = { open: "Open", pipeline: "Opening later", closed: "Closed" };

export function RoleRows({ roles }: { roles: Role[] }) {
  const choice = useContext(Choice);
  return (
    <ul className={s.roles}>
      {roles.map((role) => {
        const open = role.status === "open";
        const chosen = open && choice?.roleId === role.id;
        return (
          <li key={role.id} className={s.role} data-status={role.status} data-chosen={chosen || undefined}>
            <div className={s.roleMain}>
              <p className={s.rolePod}>{role.pod}</p>
              <h3>{role.title}</h3>
              <p>{role.summary}</p>
            </div>
            <dl className={s.roleFacts}>
              <div>
                <dt>Where</dt>
                <dd>{role.location}</dd>
              </div>
              <div>
                <dt>Pay band</dt>
                <dd>{role.band}</dd>
              </div>
            </dl>
            <div className={s.roleAct}>
              <span className={s.status} data-status={role.status}>
                <i aria-hidden="true" />
                {statusWord[role.status] ?? role.status}
              </span>
              {open ? (
                <a href="#apply" className={s.roleBtn} onClick={() => choice?.setRoleId(role.id)}>
                  Apply to this role
                  <Arrow />
                </a>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ApplyForm({ roles }: { roles: Role[] }) {
  const choice = useContext(Choice);
  const openRoles = useMemo(() => roles.filter((role) => role.status === "open"), [roles]);
  const [own, setOwn] = useState(openRoles[0]?.id ?? "");
  const roleId = choice?.roleId ?? own;
  const setRoleId = choice?.setRoleId ?? setOwn;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [link, setLink] = useState("");
  const [detail, setDetail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; statusToken: string; duplicate: boolean } | null>(null);

  const selectedRole = roles.find((role) => role.id === roleId) ?? null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError(null);
    if (!roleId || !name.trim() || !email.trim() || !detail.trim()) {
      setError("Complete the role, name, email, and detail fields.");
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError("That email looks off.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/careers/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roleId, name, email, link, detail }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        id?: string;
        statusToken?: string;
        duplicate?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.id || !data.statusToken) {
        throw new Error(data.error ?? "Application failed.");
      }
      setDone({ id: data.id, statusToken: data.statusToken, duplicate: Boolean(data.duplicate) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application failed.");
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <div className={s.form} role="status">
        <div className={s.done}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="15" />
            <path d="M10 16.5l4 4 8-8.5" />
          </svg>
          <h3>{done.duplicate ? "Application already on file." : "Application filed."}</h3>
          <p>
            {done.duplicate
              ? "We already have your application for this role. Use your status link to follow progress."
              : "You now have a private status link. Gate 0 instructions follow by email within one business day."}
          </p>
          <dl>
            <div>
              <dt>Reference</dt>
              <dd>{done.id}</dd>
            </div>
            <div>
              <dt>Status link</dt>
              <dd>
                <a href={`/careers/status/${done.statusToken}`}>{`/careers/status/${done.statusToken}`}</a>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    );
  }

  return (
    <form className={s.form} onSubmit={submit} noValidate aria-label="Apply to a role">
      <div className={s.formHead}>
        <span>Apply to a role</span>
        {selectedRole ? (
          <b>
            {selectedRole.band} · {selectedRole.location}
          </b>
        ) : null}
      </div>
      <div className={s.fields}>
        <label className={s.field} data-wide>
          <span>Role</span>
          <select value={roleId} onChange={(event) => setRoleId(event.target.value)} disabled={saving}>
            {openRoles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.title}
              </option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          <span>Your name</span>
          <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" disabled={saving} />
        </label>
        <label className={s.field}>
          <span>Email</span>
          <input
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            disabled={saving}
          />
        </label>
        <label className={s.field} data-wide>
          <span>
            Portfolio / GitHub / Resume link <i>Optional</i>
          </span>
          <input value={link} onChange={(event) => setLink(event.target.value)} inputMode="url" disabled={saving} />
        </label>
        <label className={s.field} data-wide>
          <span>What you would bring to this role</span>
          <textarea value={detail} onChange={(event) => setDetail(event.target.value)} rows={4} disabled={saving} />
        </label>
      </div>
      <div className={s.formFoot}>
        <p className={s.error} role="alert">
          {error}
        </p>
        <button type="submit" className={s.submit} disabled={saving}>
          {saving ? "Submitting..." : "Submit application"}
          <Arrow />
        </button>
      </div>
    </form>
  );
}
