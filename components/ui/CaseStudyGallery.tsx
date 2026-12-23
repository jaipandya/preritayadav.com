import type { ReactNode } from "react";
import { Img } from "@/components/ui/Img";
import { ContentItem } from "@/components/rendered/Content";

export interface CaseStudyImage {
  src: string;
  caption: string;
  alt: string;
  width: number;
  height: number;
  row?: number;
}

type Indexed = CaseStudyImage & { index: number };

/** Space between images, across and down. */
const GAP = 20;
/** Widest the media gets (`--r-wide` in rendered.css), the page gutters either side, and the tray padding. */
const WIDE = 800;
const PAGE_PAD = 24;
const TRAY_PAD = 20;

interface Props {
  images: CaseStudyImage[];
  /** Index of the first image to show; the ones before it are shown elsewhere (the lead image). Indexes stay the same. */
  from?: number;
  /**
   * `itemId` (rendered site only) makes each image removable from the WIP canvas: it maps an image index to the item id
   * `createWorkDetailLayout` gave that image's shape. See docs/content-overrides.md.
   */
  itemId?: (index: number) => string;
  /** Caption under an image. Defaults to the plain `caption`; the rendered site passes `Content` so canvas edits apply. */
  caption?: (index: number) => ReactNode;
}

export function CaseStudyGallery({ images, from = 0, itemId, caption = (i) => images[i].caption }: Props) {
  if (images.length <= from) return null;

  const rows = new Map<number, Indexed[]>();
  images.forEach((image, index) => {
    if (index < from) return;
    const row = image.row ?? index;
    const rowImages = rows.get(row) ?? [];
    rowImages.push({ ...image, index });
    rows.set(row, rowImages);
  });

  const inner = WIDE - TRAY_PAD * 2;
  const edge = (PAGE_PAD + TRAY_PAD) * 2;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: GAP, width: "100%" }}>
      {[...rows.entries()].map(([row, rowImages]) => (
        <div key={row} style={{ display: "flex", gap: GAP, width: "100%" }}>
          {rowImages.map((image) => {
            const totalRatio = rowImages.reduce((sum, item) => sum + item.width / item.height, 0);
            const fraction = (image.width / image.height) / totalRatio;
            const gapWidth = GAP * (rowImages.length - 1);
            const sizes = `(max-width: ${WIDE + PAGE_PAD * 2}px) calc(${fraction * 100}vw - ${(edge + gapWidth) * fraction}px), ${Math.ceil((inner - gapWidth) * fraction)}px`;
            const figure = (
              <figure key={image.src} style={{ flex: `${image.width / image.height} 1 0`, minWidth: 0 }}>
                <ImageLink image={image} sizes={sizes} />
                <figcaption className="r-caption">{caption(image.index)}</figcaption>
              </figure>
            );
            return itemId ? (
              <ContentItem key={image.src} id={itemId(image.index)}>
                {figure}
              </ContentItem>
            ) : (
              figure
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** The first image on its own, wide and above the fold, right under the case study header. */
export function CaseStudyLeadImage({ image, caption, className }: { image: CaseStudyImage; caption: ReactNode; className?: string }) {
  return (
    <figure className={className}>
      <ImageLink image={image} sizes={`(max-width: ${WIDE + PAGE_PAD * 2}px) calc(100vw - ${PAGE_PAD * 2}px), ${WIDE}px`} priority />
      <figcaption className="r-caption">{caption}</figcaption>
    </figure>
  );
}

function ImageLink({ image, sizes, priority }: { image: CaseStudyImage; sizes: string; priority?: boolean }) {
  return (
    <a
      href={image.src}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${image.alt} at full size in a new tab`}
      style={{ display: "block" }}
    >
      <Img
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={sizes}
        priority={priority}
        style={{ display: "block", width: "100%", height: "auto" }}
      />
    </a>
  );
}
