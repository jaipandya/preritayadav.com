import { Img } from "@/components/ui/Img";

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
/** Widest the media gets, the page gutters either side, and the padding around it. */
const WIDE = 800;
const PAGE_PAD = 24;
const TRAY_PAD = 20;

/** The screenshots of a case study, for the hidden article of its sketch page. The rendered site has CaseStudyFigure. */
export function CaseStudyGallery({ images }: { images: CaseStudyImage[] }) {
  if (images.length === 0) return null;

  const rows = new Map<number, Indexed[]>();
  images.forEach((image, index) => {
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
            return (
              <figure key={image.src} style={{ flex: `${image.width / image.height} 1 0`, minWidth: 0 }}>
                <ImageLink image={image} sizes={sizes} />
              </figure>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function ImageLink({ image, sizes }: { image: CaseStudyImage; sizes: string }) {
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
        style={{ display: "block", width: "100%", height: "auto" }}
      />
    </a>
  );
}
