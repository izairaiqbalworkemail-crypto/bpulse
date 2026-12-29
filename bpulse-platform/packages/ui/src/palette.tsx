// The command palette: ⌘K / Ctrl-K. It lists only destinations the caller
// provides, so it can never offer a place the person is not authorized to
// open. Pure navigation — no command here mutates anything.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Icon, type IconName } from "./icons";
import { useFocusTrap } from "./overlays";
import { cx } from "./primitives";

export type Command = {
  id: string;
  label: string;
  /** Secondary line: a project reference, a section name. */
  hint?: string;
  icon?: IconName;
  group?: string;
  onSelect: () => void;
};

export function CommandPalette({
  commands,
  placeholder = "Where to?",
}: {
  commands: Command[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const trapRef = useFocusTrap(open, () => setOpen(false));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
        setQuery("");
        setCursor(0);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return commands;
    return commands.filter(
      (command) =>
        command.label.toLowerCase().includes(term) ||
        (command.hint ?? "").toLowerCase().includes(term) ||
        (command.group ?? "").toLowerCase().includes(term),
    );
  }, [commands, query]);

  const select = useCallback(
    (command: Command) => {
      setOpen(false);
      command.onSelect();
    },
    [],
  );

  if (!open) return null;

  return (
    <div
      className="palette-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label="Go to" ref={trapRef} tabIndex={-1}>
        <div className="palette__search">
          <Icon name="search" size={15} />
          <input
            ref={inputRef}
            className="palette__input"
            aria-label="Search destinations"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-options"
            aria-activedescendant={visible[cursor] ? `palette-opt-${visible[cursor].id}` : undefined}
            placeholder={placeholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCursor(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setCursor((c) => Math.min(c + 1, visible.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (event.key === "Enter" && visible[cursor]) {
                event.preventDefault();
                select(visible[cursor]);
              }
            }}
          />
          <kbd className="palette__kbd">esc</kbd>
        </div>
        <ul className="palette__options" role="listbox" id="palette-options">
          {visible.length === 0 ? (
            <li className="palette__empty">Nothing matches.</li>
          ) : (
            visible.map((command, index) => (
              <li key={command.id} role="presentation">
                <button
                  type="button"
                  id={`palette-opt-${command.id}`}
                  role="option"
                  aria-selected={index === cursor}
                  className={cx("palette__option", index === cursor && "palette__option--active")}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => select(command)}
                >
                  {command.icon ? <Icon name={command.icon} size={14} /> : null}
                  <span className="palette__label">{command.label}</span>
                  {command.hint ? <span className="palette__hint">{command.hint}</span> : null}
                  {command.group ? <span className="palette__group">{command.group}</span> : null}
                </button>
              </li>
            ))
          )}
        </ul>
        <p className="palette__foot">
          <kbd>↑</kbd>
          <kbd>↓</kbd> to choose · <kbd>↵</kbd> to open · <kbd>⌘K</kbd> to close
        </p>
      </div>
    </div>
  );
}

/** Renders nothing; a convenience for conditional palettes. */
export function NoPalette(): ReactNode {
  return null;
}
