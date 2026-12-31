import { Img } from "@/components/ui/Img";
import type { WorkItem } from "@/lib/workData";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH, workPreviews } from "./workPreviews";

/**
 * The picture of a project, next to its row in the same card. What it looks like is up to the style. The quiet one
 * only has room for the featured projects (`peek`): beside the column, while the row is pointed at or focused.
 * Must directly follow the row, CSS counts on it (`.r-peek` in rendered.css).
 * Decorative: the row says what the project is. A picture that is not shown is not downloaded.
 */
export function WorkPreview({ item, peek = false }: { item: WorkItem; peek?: boolean }) {
  const preview = workPreviews[item.slug];
  if (!preview) return null;
  const caption = preview.caption === undefined ? undefined : item.atAGlanceImages?.[preview.caption]?.caption;
  return (
    <div className={peek ? "r-shot r-peek" : "r-shot"} data-kind={preview.drawing ? "drawing" : "screen"} aria-hidden="true">
      <Img src={preview.src} alt="" width={PREVIEW_WIDTH} height={PREVIEW_HEIGHT} sizes="auto, (max-width: 720px) 100vw, 640px" />
      {peek && caption && (
        <p className="r-caption">{caption}</p>
      )}
    </div>
  );
}
