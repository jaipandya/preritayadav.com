import { useEffect, type RefObject } from "react";

/** Closes an open menu on a press outside `ref`, or on Escape. `close` must be stable (a state setter or a callback). */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    function onPress(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      // Focus must not stay on a menu item that is about to disappear.
      if (ref.current?.contains(document.activeElement)) ref.current.querySelector("button")?.focus();
      close();
    }
    // Not mousedown: Quickdraw cancels touches on the canvas, so browsers send no mouse events for them.
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}
