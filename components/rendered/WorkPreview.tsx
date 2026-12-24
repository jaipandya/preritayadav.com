import { Img } from "@/components/ui/Img";
import type { WorkItem } from "@/lib/workData";
import { Content } from "./Content";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH, workPreviews } from "./workPreviews";

/**
 * A look at a featured project, in the empty space right of the column while its row is pointed at or focused.
 * Must directly follow the row: CSS shows it (`.r-peek` in rendered.css). It is out of the flow, so nothing moves.
 * Decorative: the row says what the project is, and screens without room or a mouse never load it.
 */
export function WorkPreview({ item }: { item: WorkItem }) {
  const preview = workPreviews[item.slug];
  if (!preview) return null;
  const caption = preview.caption === undefined ? undefined : item.atAGlanceImages?.[preview.caption]?.caption;
  return (
    <div className="r-peek" aria-hidden="true">
      <Img src={preview.src} alt="" width={PREVIEW_WIDTH} height={PREVIEW_HEIGHT} sizes="390px" />
      {caption && (
        <p className="r-caption">
          <Content k={`work.${item.slug}.atAGlanceImages.${preview.caption}.caption`} fallback={caption} />
        </p>
      )}
    </div>
  );
}
