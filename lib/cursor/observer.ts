/** Notices what the visitor does to the canvas, by comparing it before and after. Previews are not in it, so she never notices herself. */
import type { AnyShape, Editor, Vec } from "@/lib/canvas";
import type { Trigger } from "./types";

export type Seen = { trigger: Trigger; at: Vec } | "reset" | null;

type Before = Map<string, AnyShape>;

/** The most telling change between two states of the canvas. */
export function compare(before: Before, after: Before): Seen {
  if (before.size && ![...before.keys()].some((id) => after.has(id))) return "reset";
  const at = (s: AnyShape): Vec => {
    const { w, h } = s.props as { w?: number; h?: number };
    return { x: s.x + Math.min(w ?? 40, 240) / 2, y: s.y + Math.min(h ?? 30, 120) / 2 };
  };
  for (const [id, shape] of after) {
    const old = before.get(id);
    if (!old) return shape.type === "draw" || shape.type === "text" ? { trigger: "drew", at: at(shape) } : null;
    if (old === shape) continue;
    if (old.props.text !== shape.props.text || old.props.label !== shape.props.label || old.props.title !== shape.props.title) return { trigger: "edited", at: at(shape) };
    if (Math.hypot(old.x - shape.x, old.y - shape.y) > 6) return { trigger: "moved", at: at(shape) };
  }
  for (const [id, shape] of before) if (!after.has(id)) return { trigger: "deleted", at: at(shape) };
  return null;
}

const shapesOf = (editor: Editor): Before => new Map(editor.getCurrentPageShapes().map((s) => [s.id, s]));

/** Calls `onSeen` once the visitor has finished something. Returns a cleanup function. */
export function observe(editor: Editor, busy: () => boolean, onSeen: (seen: Exclude<Seen, null>) => void) {
  let before = shapesOf(editor);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const look = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Still drawing or typing: look again when that is done.
      if (busy()) return look();
      const after = shapesOf(editor);
      const seen = compare(before, after);
      before = after;
      if (seen) onSeen(seen);
    }, 350);
  };
  const off = editor.on("document", look);
  return {
    /** A change that was not the visitor's own doing. */
    skip: () => void (before = shapesOf(editor)),
    stop: () => {
      clearTimeout(timer);
      off();
    },
  };
}
