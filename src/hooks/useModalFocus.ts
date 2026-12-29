import { type RefObject, useEffect } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Traps Tab/Shift+Tab inside an open dialog and restores focus to the opener on close.
 */
export function useModalFocus(
  isOpen: boolean,
  containerRef: RefObject<HTMLElement | null>,
  autoFocusFirst = true,
): void {
  useEffect(() => {
    if (!isOpen) return;
    const prevActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const container = containerRef.current;

    const timer = autoFocusFirst
      ? window.setTimeout(() => {
          const focusables = container
            ? Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => el.offsetParent !== null)
            : [];
          focusables[0]?.focus();
        }, 0)
      : null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !container) return;
      const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null,
      );
      if (focusables.length === 0) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      prevActive?.focus();
    };
  }, [isOpen, containerRef, autoFocusFirst]);
}
