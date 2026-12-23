/**
 * Case study screenshots on the canvas load a copy close to the size they show on screen, not the original file.
 * No React or canvas runtime here, so it is easy to test. The copies are described in lib/imageVariants.ts.
 */
import { imageAtWidth } from "./imageVariants";

/**
 * URL for an image at the size it is shown.
 * @param nativeWidth width of the original file in px
 * @param screenScale on-screen size relative to the original (CSS px), see `steppedScreenScale`
 * @param dpr device pixel ratio
 */
export function optimizedImageUrl(src: string, nativeWidth: number, screenScale: number, dpr = 1) {
  return imageAtWidth(src, Math.ceil(nativeWidth * screenScale * dpr));
}

/**
 * On-screen scale of an image rounded up to a power of two (at least 1/8), so zooming only asks for a new
 * size when the image doubles or halves on screen, not on every zoom step.
 */
export function steppedScreenScale(screenScale: number) {
  if (!(screenScale > 0)) return 1 / 8;
  return Math.max(1 / 8, 2 ** Math.ceil(Math.log2(screenScale)));
}
