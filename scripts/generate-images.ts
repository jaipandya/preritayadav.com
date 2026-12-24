/**
 * Writes the resized copies described in lib/imageVariants.ts to public/_img (not in git), and lib/imageSizes.json.
 * Runs at the start of `astro dev` and `astro build` (astro.config.ts). Copies that are newer than their image are kept.
 */
import { mkdir, readdir, stat, writeFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { VARIANT_QUALITY, VARIANT_WIDTHS, variantPath } from "../lib/imageVariants.ts";

const PUBLIC = "public";
const SIZES_FILE = "lib/imageSizes.json";
const modified = (file: string) => stat(file).then((s) => s.mtimeMs, () => 0);

export async function generateImages() {
  const files = (await readdir(PUBLIC, { recursive: true }))
    .filter((f) => /\.(webp|png|jpe?g)$/.test(f) && !f.startsWith("_img") && !/^(apple-touch-)?icon/.test(f))
    .sort();
  const sizes: Record<string, number> = {};
  let made = 0;
  await Promise.all(
    files.map(async (file) => {
      const src = `/${file}`;
      const input = join(PUBLIC, file);
      const { width } = await sharp(input).metadata();
      sizes[src] = width;
      const changed = await modified(input);
      for (const w of VARIANT_WIDTHS.filter((v) => v < width)) {
        const output = join(PUBLIC, variantPath(src, w));
        if ((await modified(output)) > changed) continue;
        await mkdir(dirname(output), { recursive: true });
        await sharp(input).resize(w).webp({ quality: VARIANT_QUALITY }).toFile(output);
        made++;
      }
    })
  );
  const json = JSON.stringify(Object.fromEntries(files.map((f) => [`/${f}`, sizes[`/${f}`]])), null, 2) + "\n";
  if (json !== (await readFile(SIZES_FILE, "utf8").catch(() => ""))) await writeFile(SIZES_FILE, json);
  return { images: files.length, made };
}
