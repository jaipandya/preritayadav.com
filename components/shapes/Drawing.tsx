import { Img } from "@/components/ui/Img";
import { useEditorValue } from "@/lib/canvas";
import { steppedScreenScale } from "@/lib/canvasAssets";
import { drawingSrc, type DrawingName } from "@/lib/drawings";

/** A pencil drawing inside a shape, as large as fits in `w` by `h`. Decoration: the text next to it says what it is about. */
export function Drawing({ name, w, h, priority }: { name: DrawingName; w: number; h: number; priority?: boolean }) {
  // Changes only when the drawing doubles or halves on screen, so zooming does not load a new size at every step.
  const scale = useEditorValue((editor) => steppedScreenScale(editor.getZoomLevel()), { camera: true });
  return (
    <Img
      src={drawingSrc(name)}
      alt=""
      width={Math.round(w)}
      height={Math.round(h)}
      sizes={`${Math.ceil(w * scale)}px`}
      priority={priority}
      // Never the browser's own image drag or long press menu: the shape around it is what moves.
      style={{ display: "block", width: w, height: h, maxWidth: "none", objectFit: "contain", pointerEvents: "none", userSelect: "none" }}
    />
  );
}
