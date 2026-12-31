import { Img } from "@/components/ui/Img";
import type { CaseStudyImage } from "@/components/ui/CaseStudyGallery";

/** Widest a screenshot gets in any style of the rendered site. The quiet one stops at 800px (`--r-wide` in rendered.css). */
const SIZES = "(max-width: 1240px) 100vw, 1240px";

/**
 * A case study screenshot that opens full size in a new tab. `lead` is the one above the fold, under the header.
 * The slides have their caption drawn in, too small to read on a phone, so styles can show it as text there.
 */
export function CaseStudyFigure({ image, lead = false, className }: { image: CaseStudyImage; lead?: boolean; className?: string }) {
  return (
    <figure className={`r-figure ${className ?? ""}`}>
      <a href={image.src} target="_blank" rel="noopener noreferrer" aria-label={`Open ${image.alt} at full size in a new tab`}>
        <Img
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes={lead ? SIZES : `auto, ${SIZES}`}
          priority={lead}
        />
      </a>
      {/* The link already says this. */}
      <figcaption className="r-figure-caption" aria-hidden="true">{image.caption}</figcaption>
    </figure>
  );
}
