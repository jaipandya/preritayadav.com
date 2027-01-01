import type { Editor } from "@/lib/canvas";
import { bind, withContent } from "./contentOverrides";

export const CANVAS_W = 560;
export const LEFT_PAD = 20;

/** Put the middle of the page in the middle of the window. The camera counts in page units, so half the window is divided by the zoom. */
export function centerCamera(editor: Editor, { y = 0, z = 1 }: { y?: number; z?: number } = {}) {
  const vb = editor.getViewportScreenBounds();
  editor.setCamera({ x: vb.width / 2 / z - CANVAS_W / 2, y, z });
}

/** Below this window width the page is shown zoomed out. */
const PHONE_MAX = 768;
export const isPhoneWindow = () => typeof window !== "undefined" && window.innerWidth < PHONE_MAX;

/** The zoom a page opens at: real size, or small enough to see the whole width on a phone. */
export function openingZoom(editor: Editor) {
  return isPhoneWindow() ? Math.min(0.5, editor.getViewportScreenBounds().width / CANVAS_W) : 1;
}

/**
 * The place a visitor left a page at only fits a window as wide as the one it was saved in. In any other, the page goes
 * back to the middle at its opening zoom, at the height they had scrolled to.
 */
export function restoreCamera(editor: Editor, savedWidth: number | null) {
  const { width } = editor.getViewportScreenBounds();
  if (savedWidth !== null && Math.abs(savedWidth - width) < 1) return;
  centerCamera(editor, { y: editor.getCamera().y, z: openingZoom(editor) });
}

/** Keeps what is in the middle of the window there when its width changes. Returns a cleanup function. */
export function keepCentered(editor: Editor) {
  let { width } = editor.getViewportScreenBounds();
  let zoom = openingZoom(editor);
  const observer = new ResizeObserver(() => {
    const { width: now } = editor.getViewportScreenBounds();
    if (!now || now === width) return;
    const { x, y, z } = editor.getCamera();
    const opening = openingZoom(editor);
    // From a phone to a desktop width, or a phone turned on its side: the page needs another zoom.
    if (opening !== zoom && z === zoom) centerCamera(editor, { y, z: opening });
    else editor.setCamera({ x: x + (now - width) / 2 / z, y, z });
    width = now;
    zoom = opening;
  });
  observer.observe(editor.getContainer());
  return () => observer.disconnect();
}

export function createBackButton(
  editor: Editor,
  x: number,
  y: number,
  variationId: string,
  opts?: { w?: number; h?: number; label?: string; href?: string; labelKey?: string }
) {
  editor.createShape({
    type: "hand-drawn-button",
    x,
    y,
    props: {
      w: opts?.w ?? 120,
      h: opts?.h ?? 32,
      label: opts?.label ?? "← Back home",
    },
    meta: withContent(
      { componentType: "button", variationId, href: opts?.href ?? "/" },
      ...(opts?.labelKey ? [bind(opts.labelKey, opts?.label ?? "← Back home", { prop: "label" })] : [])
    ),
  });
}
