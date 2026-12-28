import type { ButtonHTMLAttributes, ReactNode } from "react";

/** A card with a hairline edge and a soft shadow. One radius, one surface. */
export function Card({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return <Tag className={`card ${className}`.trim()}>{children}</Tag>;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet" | "danger";
  /** An arrow nested in a circle, per the house rule. */
  arrow?: boolean;
};

export function Button({ variant = "primary", arrow, children, className = "", ...rest }: ButtonProps) {
  return (
    <button className={`button button--${variant} ${className}`.trim()} {...rest}>
      <span>{children}</span>
      {arrow ? (
        <span className="button__arrow" aria-hidden="true">
          →
        </span>
      ) : null}
    </button>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
      {hint ? <span className="field__hint">{hint}</span> : null}
    </label>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function Notice({ tone = "neutral", children }: { tone?: "neutral" | "warn" | "ok"; children: ReactNode }) {
  return <p className={`notice notice--${tone}`}>{children}</p>;
}
