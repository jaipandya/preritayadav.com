import type { CSSProperties } from "react";
import { imageAtWidth, imageSrcSet } from "@/lib/imageVariants";

/**
 * An image from /public in the size the screen needs (lib/imageVariants.ts). `width` and `height` keep its place while
 * it loads. `priority` is for the main image above the fold; everything else loads when it is near the screen.
 */
export function Img({
  src,
  alt,
  width,
  height,
  sizes,
  priority = false,
  blurDataURL,
  className,
  style,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  priority?: boolean;
  /** Tiny preview shown until the image has loaded. */
  blurDataURL?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <img
      // Before `src`: some browsers start loading as soon as that is set.
      sizes={sizes}
      srcSet={imageSrcSet(src)}
      src={imageAtWidth(src, width)}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={className}
      style={blurDataURL ? { backgroundImage: `url("${blurDataURL}")`, backgroundSize: "cover", ...style } : style}
    />
  );
}
