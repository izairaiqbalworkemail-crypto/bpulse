import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  "a[href], button:not([disabled]), input:not([disabled]), [tabindex='0']";

/**
 * What a modal surface owes the page while it is open: the page behind does
 * not scroll, Tab stays inside, Escape closes, and focus goes back to
 * whatever opened it.
 */
export function useDialog(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void
) {
  useEffect(() => {
    if (!open) return;
    const surface = ref.current;
    if (!surface) return;

    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      [...surface.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !el.closest("[inert]") && el.tabIndex !== -1
      );
    const initial =
      surface.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[0];
    (initial ?? surface).focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !surface.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (active === last || !surface.contains(active))
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus();
    };
    // `onClose` is intentionally left out: it is a fresh function each render
    // and re-running this effect would steal focus back to the first control.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ref]);
}
