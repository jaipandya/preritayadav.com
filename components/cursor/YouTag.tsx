import { useEffect, useRef } from "react";
import type { Editor } from "@/lib/canvas";
import { colors } from "@/lib/colors";
import { presence } from "@/lib/cursorContent";

/** The visitor's own name tag, next to their mouse while she is there. Touch has no pointer to put it on. */
export function YouTag({ editor }: { editor: Editor }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = editor.getContainer();
    const move = (e: PointerEvent) => {
      const tag = ref.current;
      if (!tag) return;
      const { x, y } = editor.getViewportScreenBounds();
      tag.style.transform = `translate(${e.clientX - x}px, ${e.clientY - y}px)`;
      tag.dataset.shown = String(e.pointerType === "mouse");
    };
    const leave = () => ref.current && (ref.current.dataset.shown = "false");
    container.addEventListener("pointermove", move, true);
    container.addEventListener("pointerleave", leave);
    return () => {
      container.removeEventListener("pointermove", move, true);
      container.removeEventListener("pointerleave", leave);
    };
  }, [editor]);
  return (
    <div ref={ref} className="pc-you" data-shown="false" aria-hidden="true">
      <span style={{ background: colors.you }}>{presence.you}</span>
    </div>
  );
}
