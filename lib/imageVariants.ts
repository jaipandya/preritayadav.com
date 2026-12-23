/**
 * Resized copies of the images in /public, made at build time by scripts/generate-images.ts into /public/_img.
 * The case study screenshots are far larger than they show on screen, so pages ask for the size they need.
 * `imageSizes.json` lists every image that has copies, with its width: the script writes it, do not edit it.
 */
import imageSizes from "./imageSizes.json";

export const VARIANT_WIDTHS = [64, 128, 256, 384, 640, 828, 1080, 1200, 1600];
export const VARIANT_QUALITY = 75;

const SIZES: Record<string, number> = imageSizes;

/** Path of the copy of `src` that is `width` px wide. */
export function variantPath(src: string, width: number) {
  return `/_img${src.replace(/\.\w+$/, "")}-${width}.webp`;
}

/** Every size of an image, smallest first and ending with the original. Just the original if it has no copies. */
export function variantsOf(src: string): Array<{ src: string; width: number }> {
  const original = SIZES[src];
  if (!original) return [{ src, width: Infinity }];
  return [
    ...VARIANT_WIDTHS.filter((w) => w < original).map((width) => ({ src: variantPath(src, width), width })),
    { src, width: original },
  ];
}

/** The smallest size that covers `width` px, or the original. */
export function imageAtWidth(src: string, width: number): string {
  const variants = variantsOf(src);
  return (variants.find((v) => v.width >= width) ?? variants[variants.length - 1]).src;
}

/** `srcset` with every size, or undefined for an image without copies (SVG, remote). */
export function imageSrcSet(src: string): string | undefined {
  const variants = variantsOf(src);
  return variants.length > 1 ? variants.map((v) => `${v.src} ${v.width}w`).join(", ") : undefined;
}
