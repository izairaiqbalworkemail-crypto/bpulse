import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

/** Join truthy class names. Every component here composes through this. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

// ── Text ──────────────────────────────────────────────────────────────

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("eyebrow", className)}>{children}</p>;
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("muted", className)}>{children}</span>;
}

// ── Button ────────────────────────────────────────────────────────────

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "link";
type ButtonSize = "sm" | "md";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** An arrow nested in a circle, per the house rule. */
  arrow?: boolean;
  loading?: boolean;
  block?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  arrow,
  loading,
  block,
  children,
  className,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cx("btn", `btn--${variant}`, `btn--${size}`, block && "btn--block", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className="btn__label">{children}</span>
      {arrow ? (
        <span className="btn__arrow" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M3 8h9M8.5 4.2 12.3 8l-3.8 3.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      ) : null}
    </button>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  size?: ButtonSize;
};

export function IconButton({ label, size = "md", className, children, ...rest }: IconButtonProps) {
  return (
    <button
      className={cx("iconbtn", `iconbtn--${size}`, className)}
      aria-label={label}
      title={label}
      {...rest}
    >
      {children}
    </button>
  );
}

// ── Surfaces ──────────────────────────────────────────────────────────

export function Card({
  children,
  className,
  as: Tag = "section",
  padded = true,
  interactive,
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "li";
  padded?: boolean;
  interactive?: boolean;
}) {
  return (
    <Tag className={cx("card", padded && "card--padded", interactive && "card--interactive", className)}>
      {children}
    </Tag>
  );
}

/** A titled block: heading on the left, one action on the right. */
export function SectionHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("section-head", className)}>
      <div className="section-head__text">
        <h2 className="section-head__title">{title}</h2>
        {description ? <p className="section-head__desc">{description}</p> : null}
      </div>
      {action ? <div className="section-head__action">{action}</div> : null}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cx("divider", className)} />;
}

export function Notice({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "warn" | "ok" | "info";
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cx("notice", `notice--${tone}`, className)} role={tone === "warn" ? "alert" : undefined}>
      {children}
    </p>
  );
}

// ── Form ──────────────────────────────────────────────────────────────

/**
 * A labelled control. The label wraps the control, so the association is
 * native: no id plumbing, and clicking the label still focuses the input.
 */
export function Field({
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("field", className)}>
      <span className="field__label">
        {label}
        {optional ? <span className="field__optional">optional</span> : null}
      </span>
      {children}
      {error ? (
        <span className="field__error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="field__hint">{hint}</span>
      ) : null}
    </label>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

export function Input({ invalid, className, ...rest }: InputProps) {
  return <input className={cx("input", invalid && "input--invalid", className)} aria-invalid={invalid || undefined} {...rest} />;
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };

export function Textarea({ invalid, className, ...rest }: TextareaProps) {
  return (
    <textarea
      className={cx("input textarea", invalid && "input--invalid", className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className, children, ...rest }: SelectProps) {
  return (
    <span className={cx("select", className)}>
      <select className="select__el" {...rest}>
        {children}
      </select>
      <span className="select__caret" aria-hidden="true">
        <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </span>
  );
}

export function Checkbox({
  label,
  hint,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className={cx("check", className)}>
      <input type="checkbox" className="check__box" {...rest} />
      <span className="check__text">
        <span className="check__label">{label}</span>
        {hint ? <span className="check__hint">{hint}</span> : null}
      </span>
    </label>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
  className?: string;
}) {
  return (
    <span className={cx("search", className)}>
      <span className="search__icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="7" cy="7" r="4.4" />
          <path d="m10.4 10.4 3 3" strokeLinecap="round" />
        </svg>
      </span>
      <input
        className="search__input"
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button type="button" className="search__clear" aria-label="Clear search" onClick={() => onChange("")}>
          <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="m2.5 2.5 7 7m0-7-7 7" strokeLinecap="round" />
          </svg>
        </button>
      ) : null}
    </span>
  );
}

// ── Status and identity ───────────────────────────────────────────────

type Tone = "neutral" | "blue" | "green" | "amber" | "coral" | "violet";

export function Badge({
  children,
  tone = "neutral",
  dot,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cx("badge", `badge--${tone}`, className)}>
      {dot ? <span className="badge__dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/** Maps a record's own vocabulary onto a tone. Unknown values stay neutral. */
export function toneForStatus(status: string): Tone {
  switch (status) {
    case "on_track":
    case "completed":
    case "delivered":
    case "active":
    case "won":
    case "published":
    case "open":
    case "approved":
      return "green";
    case "at_risk":
    case "delayed":
    case "in_progress":
    case "proposal":
    case "assessing":
    case "retry_wait":
    case "changes_requested":
      return "amber";
    case "blocked":
    case "failed":
    case "bounced":
    case "complained":
    case "dead":
    case "lost":
      return "coral";
    case "paused":
    case "closed":
    case "archived":
    case "deferred":
    case "suppressed":
      return "neutral";
    case "scoping":
    case "planned":
    case "queued":
    case "received":
    case "pending":
    case "in_review":
    case "submitted":
      return "blue";
    default:
      return "neutral";
  }
}

/** Turns an underscore status into readable sentence case. */
export function humanize(value: string | null | undefined): string {
  if (!value) return "";
  return value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
}

const AVATAR_TONES = ["slate", "blue", "violet", "green", "amber", "coral"] as const;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 100000;
  }
  return hash;
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string | null | undefined;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const tone = AVATAR_TONES[hashString(name ?? "?") % AVATAR_TONES.length] ?? "slate";
  return (
    <span className={cx("avatar", `avatar--${size}`, `avatar--${tone}`, className)} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, limit = 4 }: { names: string[]; limit?: number }) {
  const shown = names.slice(0, limit);
  const rest = names.length - shown.length;
  return (
    <span className="avatar-stack">
      {shown.map((name, index) => (
        <Avatar key={`${name}-${index}`} name={name} size="xs" />
      ))}
      {rest > 0 ? <span className="avatar avatar--xs avatar--more">+{rest}</span> : null}
    </span>
  );
}

// ── Navigation ────────────────────────────────────────────────────────

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  items: Array<{ value: T; label: string; count?: number }>;
  label: string;
}) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={value === item.value}
          className={cx("tabs__item", value === item.value && "is-active")}
          onClick={() => onChange(item.value)}
        >
          {item.label}
          {typeof item.count === "number" ? <span className="tabs__count">{item.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

// ── Feedback ──────────────────────────────────────────────────────────

export function ProgressBar({
  value,
  label,
  tone = "blue",
}: {
  value: number;
  label: string;
  tone?: "blue" | "green" | "amber" | "coral";
}) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={cx("progress", `progress--${tone}`)}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span className="progress__fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Skeleton({ className, lines = 1 }: { className?: string; lines?: number }) {
  return (
    <span className={cx("skeleton", className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className="skeleton__line" style={{ width: `${100 - index * 12}%` }} />
      ))}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon ? <div className="empty-state__icon">{icon}</div> : null}
      <p className="empty-state__title">{title}</p>
      {body ? <div className="empty-state__body">{body}</div> : null}
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  );
}

export function KeyValue({ items }: { items: Array<{ label: string; value: ReactNode; mono?: boolean }> }) {
  return (
    <dl className="kv">
      {items.map((item) => (
        <div key={item.label} className="kv__row">
          <dt className="kv__label">{item.label}</dt>
          <dd className={cx("kv__value", item.mono && "mono")}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Relative time without a date library. Falls back to an absolute date. */
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.round((Date.now() - then) / 1000);
  const future = seconds < 0;
  const abs = Math.abs(seconds);

  const units: Array<[number, Intl.RelativeTimeFormatUnit]> = [
    [60, "second"],
    [3600, "minute"],
    [86400, "hour"],
    [604800, "day"],
    [2629800, "week"],
    [31557600, "month"],
    [Infinity, "year"],
  ];

  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  let previous = 1;
  for (const [limit, unit] of units) {
    if (abs < limit) {
      const amount = Math.max(1, Math.round(abs / previous));
      return formatter.format(future ? amount : -amount, unit);
    }
    previous = limit;
  }
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function absoluteTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** A day heading for a message list: Today, Yesterday, then a real date. */
export function dayLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const startOf = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const diff = Math.round((startOf(today) - startOf(date)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff > 1 && diff < 7) {
    return date.toLocaleDateString("en-GB", { weekday: "long" });
  }
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function clockTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function isSameDay(a: string, b: string): boolean {
  const first = new Date(a);
  const second = new Date(b);
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}
