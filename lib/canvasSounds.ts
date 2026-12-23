import type { Editor } from "@/lib/canvas";
import { desk, hand, keyboard } from "./foley";

/**
 * The sounds of working on the canvas (lib/foley.ts): chalk and the eraser follow the pointer, and typing in a
 * shape sounds like a mechanical keyboard. Picking something up is a soft touch, deleting it crushes paper.
 *
 * Listens on the document, while capturing: Quickdraw captures the pointer while drawing, and text fields on the
 * canvas keep their key presses to themselves.
 *
 * Returns a cleanup function to remove all listeners.
 */
export function attachCanvasSounds(editor: Editor): () => void {
  let pointer: number | null = null;
  let picked = "";
  let tool = editor.getCurrentToolId();
  const offTool = editor.on("change", () => {
    if (editor.getEditingShapeId()) keyboard.ready();
    const next = editor.getCurrentToolId();
    if (next === tool) return;
    tool = next;
    if (tool === "draw") hand.ready("chalk");
    if (tool === "eraser") hand.ready("eraser");
    if (tool === "text") keyboard.ready();
  });

  const onPointerDown = (e: PointerEvent) => {
    if (pointer !== null || e.button !== 0 || !editor.getContainer().contains(e.target as Node)) return;
    if (tool !== "draw" && tool !== "eraser") return;
    pointer = e.pointerId;
    hand.down(tool === "draw" ? "chalk" : "eraser", { x: e.clientX, y: e.clientY });
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerId === pointer) hand.move({ x: e.clientX, y: e.clientY }, e.pressure || 0.5);
  };
  const onPointerUp = (e: PointerEvent) => {
    if (tool === "select" && e.type === "pointerup" && editor.getContainer().contains(e.target as Node)) {
      // The canvas works out the selection after this event.
      const before = editor.getSelectedShapeIds().join();
      setTimeout(() => {
        const now = editor.getSelectedShapeIds().join();
        if (now && (now !== picked || now !== before)) desk.play("soft");
        picked = now;
      });
    }
    if (e.pointerId !== pointer) return;
    pointer = null;
    hand.up();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const command = e.metaKey || e.ctrlKey;
    if (editor.getEditingShapeId()) {
      if (!command) keyboard.down(e);
    } else if (command && e.key.toLowerCase() === "z") {
      desk.play("flick");
    } else if ((e.key === "Backspace" || e.key === "Delete") && editor.getSelectedShapeIds().length > 0) {
      desk.play("crush");
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keyboard.up(e);
  const onBlur = () => keyboard.forget();

  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("pointermove", onPointerMove, true);
  document.addEventListener("pointerup", onPointerUp, true);
  document.addEventListener("pointercancel", onPointerUp, true);
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", onBlur);

  return () => {
    offTool();
    hand.up();
    keyboard.forget();
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("pointermove", onPointerMove, true);
    document.removeEventListener("pointerup", onPointerUp, true);
    document.removeEventListener("pointercancel", onPointerUp, true);
    document.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("keyup", onKeyUp, true);
    window.removeEventListener("blur", onBlur);
  };
}
