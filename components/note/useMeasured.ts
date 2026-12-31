import { useEffect, useRef, type RefObject } from "react";

/** Runs `measure` now, when the fonts are there, and whenever the size of the element changes. */
export function useMeasured(ref: RefObject<HTMLElement | null>, measure: () => void, deps: unknown[]) {
  const latest = useRef(measure);
  useEffect(() => {
    latest.current = measure;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => latest.current());
    };
    const observer = new ResizeObserver(run);
    observer.observe(el);
    document.fonts.addEventListener("loadingdone", run);
    void document.fonts.ready.then(run);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", run);
    };
    // What changes the measurements without changing the size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
