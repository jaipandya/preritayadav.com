/**
 * Turns a scanned or photographed drawing on white paper into one for the sketch site: the paper becomes see-through,
 * the empty edges are cut off, and it is saved as `public/drawings/<name>.webp` (names are in lib/drawings.ts).
 *
 *   bun scripts/prepare-drawing.ts <file> <name> [darker, 1 = as it is] [left,top,width,height]
 */
import { mkdir } from "node:fs/promises";
import sharp, { type Region } from "sharp";

const LONGEST_SIDE = 900;
/** Paper is never perfectly white. Anything lighter than this counts as paper. */
const PAPER = 14;

export async function prepareDrawing(input: string | Buffer, name: string, darker = 1, crop?: Region) {
  const image = sharp(input).flatten({ background: "white" });
  const { data, info } = await (crop ? image.extract(crop) : image).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    const rgb = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    // How much pencil is on this spot, and which colour gives the same result over white.
    const covered = 255 - Math.min(...rgb);
    if (covered <= PAPER) continue;
    rgb.forEach((c, k) => (out[i * 4 + k] = Math.round(255 - ((255 - c) * 255) / covered)));
    out[i * 4 + 3] = Math.min(255, Math.round((((covered - PAPER) * 255) / (255 - PAPER)) * darker));
  }
  await mkdir("public/drawings", { recursive: true });
  const raw = { width: info.width, height: info.height, channels: 4 as const };
  // A strongly see-through speck at the edge is dust: it must not stop the trim.
  const { info: cut } = await sharp(out, { raw }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 40 }).png().toBuffer({ resolveWithObject: true });
  await sharp(out, { raw })
    .extract({ left: -(cut.trimOffsetLeft ?? 0), top: -(cut.trimOffsetTop ?? 0), width: cut.width, height: cut.height })
    .resize(LONGEST_SIDE, LONGEST_SIDE, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(`public/drawings/${name}.webp`);
}

if (import.meta.main) {
  const [file, name, darker, crop] = process.argv.slice(2);
  if (!file || !name) throw new Error("Usage: bun scripts/prepare-drawing.ts <file> <name> [darker] [left,top,width,height]");
  const [left, top, width, height] = (crop ?? "").split(",").map(Number);
  await prepareDrawing(file, name, Number(darker ?? 1), crop ? { left, top, width, height } : undefined);
}
