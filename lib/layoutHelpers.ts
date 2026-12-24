import type { Editor } from "@/lib/canvas";
import { bind, withContent } from "./contentOverrides";

export const CANVAS_W = 560;
export const LEFT_PAD = 20;

/** Put the middle of the page in the middle of the window. The camera counts in page units, so half the window is divided by the zoom. */
export function centerCamera(editor: Editor, { y = 0, z = 1 }: { y?: number; z?: number } = {}) {
  const vb = editor.getViewportScreenBounds();
  editor.setCamera({ x: vb.width / 2 / z - CANVAS_W / 2, y, z });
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
