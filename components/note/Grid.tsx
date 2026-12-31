import { useEffect, useState, type RefObject } from "react";
import { note } from "@/lib/noteContent";

type Found = { left: number; top: number; width: number; height: number; text: string; below: boolean };

const TEXT = "h1, h2, h3, p, a, button, span, td, th, summary";
const nameOf = (family: string) => family.split(",")[0].replace(/["']/g, "").replace(/-[0-9a-f]{8,}$/, "");

function read(el: Element): Found {
  const { left, top, width, height } = el.getBoundingClientRect();
  const { fontFamily, fontWeight, fontSize, lineHeight } = getComputedStyle(el);
  const [size, line] = [fontSize, lineHeight].map((v) => Math.round(parseFloat(v) * 10) / 10);
  return { left, top, width, height, below: top < 48, text: `${nameOf(fontFamily)} ${fontWeight}, ${size}/${line || size}, ${Math.round(width)} by ${Math.round(height)}` };
}

/** The lines the text stands on, and the measurements of what the pointer is over. The G key switches it. */
export function Grid({ root }: { root: RefObject<HTMLElement | null> }) {
  const [on, setOn] = useState(false);
  const [found, setFound] = useState<Found>();

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "g" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) setOn((was) => !was);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!on || !el) return;
    const point = (e: Event) => {
      const target = (e.target as Element).closest(TEXT);
      setFound(target && el.contains(target) ? read(target) : undefined);
    };
    const clear = () => setFound(undefined);
    el.addEventListener("pointerover", point);
    el.addEventListener("focusin", point);
    window.addEventListener("scroll", clear, { passive: true });
    return () => {
      el.removeEventListener("pointerover", point);
      el.removeEventListener("focusin", point);
      window.removeEventListener("scroll", clear);
      clear();
    };
  }, [on, root]);

  return (
    <>
      <button type="button" className="n-button" aria-pressed={on} onClick={() => setOn(!on)}>
        {on ? note.grid.hide : note.grid.show}
      </button>
      {on && <div className="n-grid" aria-hidden="true" />}
      {found && (
        <div className="n-found" aria-hidden="true" style={{ left: found.left, top: found.top, width: found.width, height: found.height }}>
          <span data-below={found.below ? "" : undefined}>{found.text}</span>
        </div>
      )}
    </>
  );
}
