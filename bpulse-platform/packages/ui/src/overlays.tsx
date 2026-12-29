import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { cx, IconButton } from "./primitives";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useFocusTrap(open: boolean, onDismiss: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const restore = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    restore.current = document.activeElement;

    const node = ref.current;
    if (node) {
      const first = node.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? node).focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onDismiss();
        return;
      }
      if (event.key !== "Tab" || !node) return;

      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (items.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      const target = restore.current;
      if (target instanceof HTMLElement) target.focus();
    };
  }, [open, onDismiss]);

  return ref;
}

// ── Dialog ────────────────────────────────────────────────────────────

export function Dialog({
  open,
  onDismiss,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onDismiss: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const titleId = useId();
  const descId = useId();
  const ref = useFocusTrap(open, onDismiss);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onDismiss()}>
      <div
        className={cx("dialog", `dialog--${size}`)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        ref={ref}
        tabIndex={-1}
      >
        <header className="dialog__head">
          <div>
            <h2 className="dialog__title" id={titleId}>
              {title}
            </h2>
            {description ? (
              <p className="dialog__desc" id={descId}>
                {description}
              </p>
            ) : null}
          </div>
          <IconButton label="Close dialog" onClick={onDismiss} className="dialog__close">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="m3.5 3.5 9 9m0-9-9 9" strokeLinecap="round" />
            </svg>
          </IconButton>
        </header>
        <div className="dialog__body">{children}</div>
        {footer ? <footer className="dialog__foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}

/** A destructive confirmation. Never a bare `window.confirm`. */
export function ConfirmDialog({
  open,
  onDismiss,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  busy,
  tone = "danger",
}: {
  open: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  tone?: "danger" | "primary";
}) {
  return (
    <Dialog
      open={open}
      onDismiss={onDismiss}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn--secondary btn--md" onClick={onDismiss} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={cx("btn btn--md", tone === "danger" ? "btn--danger-solid" : "btn--primary")}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </>
      }
    >
      <div className="prose">{body}</div>
    </Dialog>
  );
}

// ── Menu ──────────────────────────────────────────────────────────────

export type MenuItem =
  | { kind: "item"; label: string; onSelect: () => void; tone?: "default" | "danger"; disabled?: boolean }
  | { kind: "separator" };

/** A contextual action menu. Keyboard complete: arrows, Home, End, Escape. */
export function Menu({ label, items, align = "end" }: { label: string; items: MenuItem[]; align?: "start" | "end" }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      wrapRef.current?.querySelector<HTMLElement>("button")?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
  }, [open]);

  const onListKeyDown = (event: React.KeyboardEvent) => {
    const items = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className="menu" ref={wrapRef}>
      <IconButton
        label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor">
          <circle cx="8" cy="3.2" r="1.35" />
          <circle cx="8" cy="8" r="1.35" />
          <circle cx="8" cy="12.8" r="1.35" />
        </svg>
      </IconButton>
      {open ? (
        <div className={cx("menu__list", `menu__list--${align}`)} role="menu" ref={listRef} onKeyDown={onListKeyDown}>
          {items.map((item, index) =>
            item.kind === "separator" ? (
              <div key={index} className="menu__sep" role="separator" />
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={cx("menu__item", item.tone === "danger" && "menu__item--danger")}
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────

type ToastTone = "neutral" | "success" | "danger";
type ToastItem = { id: number; tone: ToastTone; title: string; body?: string };

const ToastContext = createContext<(tone: ToastTone, title: string, body?: string) => void>(() => {});

/** Non-blocking feedback. Never used for an error the user must resolve. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const push = useCallback((tone: ToastTone, title: string, body?: string) => {
    counter.current += 1;
    const id = counter.current;
    setItems((current) => [...current, { id, tone, title, body }]);
    window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, tone === "danger" ? 7000 : 4500);
  }, []);

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className={cx("toast", `toast--${item.tone}`)}>
            <div className="toast__text">
              <p className="toast__title">{item.title}</p>
              {item.body ? <p className="toast__body">{item.body}</p> : null}
            </div>
            <button
              type="button"
              className="toast__close"
              aria-label="Dismiss notification"
              onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}
            >
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="m2.5 2.5 7 7m0-7-7 7" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
