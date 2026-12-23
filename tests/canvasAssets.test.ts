/** Canvas images load a copy close to their on-screen size. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import sharp from "sharp";
import { optimizedImageUrl } from "../lib/canvasAssets";
import { VARIANT_WIDTHS, imageSrcSet } from "../lib/imageVariants";
import imageSizes from "../lib/imageSizes.json";
import { workItems } from "../lib/workData";

const src = "/work/epic-explore/redesigned-explore.webp";
const native = (imageSizes as Record<string, number>)[src];
const copy = (width: number) => `/_img/work/epic-explore/redesigned-explore-${width}.webp`;

describe("optimizedImageUrl", () => {
  test("asks for the on-screen size, rounded up to a width that exists", () => {
    expect(optimizedImageUrl(src, native, 300 / native, 1)).toBe(copy(384));
    // retina doubles the pixels needed
    expect(optimizedImageUrl(src, native, 300 / native, 2)).toBe(copy(640));
  });

  test("uses the original when no copy is large enough", () => {
    expect(optimizedImageUrl(src, native, 4, 2)).toBe(src);
  });

  test("leaves data URLs, SVGs and remote images alone", () => {
    for (const other of ["data:image/png;base64,AAAA", "/logos/epic.svg", "https://example.com/a.png"]) {
      expect(optimizedImageUrl(other, 100, 1)).toBe(other);
      expect(imageSrcSet(other)).toBeUndefined();
    }
  });
});

describe("imageSizes.json", () => {
  test("has the real width of every image, so no page asks for a copy that is not made", async () => {
    for (const [file, width] of Object.entries(imageSizes)) {
      expect([file, (await sharp(`public${file}`).metadata()).width]).toEqual([file, width]);
    }
  });

  test("covers every case study screenshot", () => {
    for (const { src: image } of workItems.flatMap((w) => w.atAGlanceImages ?? [])) {
      expect(existsSync(`public${image}`)).toBe(true);
      expect(imageSizes).toHaveProperty([image]);
      expect(imageSrcSet(image)!.split(", ").length).toBeGreaterThan(VARIANT_WIDTHS.filter((w) => w <= 384).length);
    }
  });
});
