"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  useRef,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { Role } from "./data";
import s from "./c5.module.css";

import Link from "next/link";
import { rolePath, statuses } from "@/lib/careers/roles";

const Choice = createContext<{
  roleId: string;
  setRoleId: (id: string) => void;
} | null>(null);

/** Shares the chosen role between the roles list and the form. */
export function RoleChoice({
  initial,
  children,
}: {
  initial: string;
  children: ReactNode;
}) {
  const [roleId, setRoleId] = useState(initial);
  const value = useMemo(() => ({ roleId, setRoleId }), [roleId]);
  return <Choice.Provider value={value}>{children}</Choice.Provider>;
}

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

export function RoleRows({ roles }: { roles: Role[] }) {
  const choice = useContext(Choice);
  return (
    <ul className={s.roles}>
      {roles.map((role) => {
        const open = role.status === "open";
        const chosen = open && choice?.roleId === role.id;
        return (
          <li
            key={role.id}
            className={s.role}
            data-status={role.status}
            data-chosen={chosen || undefined}
          >
            <div className={s.roleMain}>
              <p className={s.rolePod}>{role.pod}</p>
              <h3>
                <Link prefetch={false} href={rolePath(role)}>
                  {role.title}
                </Link>
              </h3>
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
                {statuses[role.status as keyof typeof statuses] ?? role.status}
              </span>
              {open ? (
                <a
                  href="#apply"
                  className={s.roleBtn}
                  onClick={() => choice?.setRoleId(role.id)}
                >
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
  const openRoles = roles.filter((role) => role.status === "open");
  const [own, setOwn] = useState(openRoles[0]?.id ?? "");
  const roleId = choice?.roleId ?? own;
  const setRoleId = choice?.setRoleId ?? setOwn;

  const role = openRoles.find((r) => r.id === roleId) ?? openRoles[0];
  if (!role) return null;
  return (
    <Application
      key={role.id}
      role={role}
      roles={openRoles}
      choose={setRoleId}
    />
  );
}

function Application({
  role,
  roles,
  choose,
}: {
  role: Role;
  roles: Role[];
  choose: (id: string) => void;
}) {
  const { id, title } = role;
  const key = "bp-apply-" + id;
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const receipt = useRef<HTMLHeadingElement>(null);
  const save = useCallback(() => {
    if (!form.current) return;
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({
          time: Date.now(),
          fields: Object.fromEntries(new FormData(form.current)),
        })
      );
      setHint("Draft saved in this tab for up to an hour.");
    } catch {
      setHint("Draft saving is unavailable in this browser.");
    }
  }, [key]);
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(key) || "null");
      if (!draft) {
        if (
          form.current?.querySelector(
            ":valid:is([name=name],[name=email],[name=detail])"
          )
        )
          queueMicrotask(save);
        return;
      }
      if (Date.now() - draft.time > 3600000) {
        sessionStorage.removeItem(key);
        return;
      }
      for (const field of ["name", "email", "link", "detail"]) {
        const node = form.current?.elements.namedItem(
          field
        ) as HTMLInputElement;
        if (node && !node.value) node.value = draft.fields[field] || "";
      }
      queueMicrotask(() => setHint("Draft restored in this tab."));
    } catch {}
  }, [key, save]);
  useEffect(() => {
    if (status === "done") {
      receipt.current?.focus({ preventScroll: true });
      receipt.current?.parentElement?.scrollIntoView({
        block: "center",
        behavior: "instant",
      });
    }
  }, [status]);

  if (status === "done")
    return (
      <div className={s.form} role="status">
        <div className={s.done}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="15" />
            <path d="M10 16.5l4 4 8-8.5" />
          </svg>
          <h3 ref={receipt} tabIndex={-1}>
            Thank you for applying.
          </h3>
          <p>
            Your application for {title} is on file. If you applied before, we
            kept the original.
          </p>
          <p className={s.note}>
            Check your inbox for a private link. If you need another, request
            one below.
          </p>
          <p className={s.workLink}>
            <Link prefetch={false} href="/careers/application">
              Check my application <Arrow />
            </Link>
          </p>
        </div>
      </div>
    );
  return (
    <form
      aria-label="Apply to a role"
      ref={form}
      className={s.form}
      onInput={save}
      method="post"
      action="/api/careers/apply"
      onSubmit={async (e) => {
        e.preventDefault();
        if (status === "saving") return;
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        setStatus("saving");
        setError("");
        try {
          const res = await fetch("/api/careers/apply", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fields),
            signal: AbortSignal.timeout(20000),
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            setError(
              res.status === 429
                ? "Please wait a minute before trying again."
                : data.error
            );
            setStatus("idle");
            return;
          }
          setStatus("done");
          try {
            sessionStorage.removeItem(key);
          } catch {}
        } catch {
          setError(
            "We lost the connection. Your answers are here and it’s safe to retry."
          );
          setStatus("idle");
        }
      }}
    >
      <input hidden tabIndex={-1} autoComplete="off" name="website" />
      <div className={s.formHead}>
        <span>Apply to a role</span>
        <b>
          {role.band} · {role.location}
        </b>
      </div>
      <fieldset disabled={status === "saving"} className={s.fields}>
        <label className={s.field} data-wide>
          <span>Role</span>
          <select
            name="roleId"
            value={id}
            onChange={(event) => choose(event.target.value)}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          <span>Your name</span>
          <input name="name" autoComplete="name" required maxLength={120} />
        </label>
        <label className={s.field}>
          <span>Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label className={s.field} data-wide>
          <span>
            Portfolio / GitHub / Resume link <i>Optional</i>
          </span>
          <input
            name="link"
            type="url"
            pattern="https://.+"
            title="Start with https://"
            maxLength={1024}
          />
        </label>
        <label className={s.field} data-wide>
          <span>What you would bring to this role</span>
          <textarea name="detail" required maxLength={1500} rows={4} />
        </label>
        <div className={s.draft}>
          <span aria-live="polite">{hint || "Up to 1,500 characters"}</span>
          <button
            type="reset"
            onClick={() => {
              try {
                sessionStorage.removeItem(key);
              } catch {}
              setHint("");
              setError("");
            }}
          >
            Clear draft
          </button>
        </div>
      </fieldset>
      <div className={s.formFoot}>
        {error ? (
          <p className={s.error} role="alert">
            {error}
          </p>
        ) : (
          <p className={s.policy}>
            We’ll use your details for recruitment.{" "}
            <Link prefetch={false} href="/legal/data">
              Data policy
            </Link>
          </p>
        )}
        <button
          className={s.submit}
          type="submit"
          disabled={status === "saving"}
        >
          {status === "saving" ? "Submitting…" : "Submit application"} <Arrow />
        </button>
      </div>
    </form>
  );
}
