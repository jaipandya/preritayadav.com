/**
 * Makes the previews beside the featured projects on the rendered home page (public/rendered/generated/preview-*.webp).
 * Each one is a crop of a case study screenshot, or a pencil drawing, on the same pale grey panel.
 * Run it by hand after a screenshot changes: `bun scripts/generate-work-previews.ts`.
 */
import sharp, { type OverlayOptions } from "sharp";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH } from "../components/rendered/workPreviews.ts";

const PANEL = "#f6f6f5";
const WORK = "public/work";
const DRAWING_HEIGHT = 430;

type Crop = { left: number; top: number; width: number; height: number };
type Screen = { file: string; crop: Crop; x: number; y: number; width: number; radius: number };

const rounded = (w: number, h: number, r: number, attrs: string) => `<rect width="${w}" height="${h}" rx="${r}" ${attrs}/>`;

/** A screen with round corners, a hairline and a soft shadow. Whatever falls outside the panel is cut off. */
async function layers({ file, crop, x, y, width, radius }: Screen): Promise<OverlayOptions[]> {
  const height = Math.round((crop.height / crop.width) * width);
  const w = Math.min(width, PREVIEW_WIDTH - x);
  const h = Math.min(height, PREVIEW_HEIGHT - y);
  const mask = Buffer.from(`<svg width="${width}" height="${height}">${rounded(width, height, radius, "")}</svg>`);
  const screen = await sharp(file).extract(crop).resize(width, height).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const under = `<svg width="${PREVIEW_WIDTH}" height="${PREVIEW_HEIGHT}"><defs><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter></defs>
    <g transform="translate(${x} ${y + 16})">${rounded(width, height, radius, 'fill="#000" fill-opacity=".07" filter="url(#s)"')}</g>
    <g transform="translate(${x - 1} ${y - 1})">${rounded(width + 2, height + 2, radius + 1, 'fill="#e3e3e1"')}</g></svg>`;
  return [
    { input: Buffer.from(under), left: 0, top: 0 },
    { input: await sharp(screen).extract({ left: 0, top: 0, width: w, height: h }).toBuffer(), left: x, top: y },
  ];
}

async function save(name: string, overlays: OverlayOptions[]) {
  await sharp({ create: { width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, channels: 3, background: PANEL } })
    .composite(overlays)
    .webp({ quality: 88 })
    .toFile(`public/rendered/generated/preview-${name}.webp`);
}

await save("fitpass", [
  ...(await layers({ file: `${WORK}/fitpass-partner-app/clearer-view-of-the-day.webp`, crop: { left: 589, top: 66, width: 459, height: 754 }, x: 101, y: 78, width: 273, radius: 27 })),
  ...(await layers({ file: `${WORK}/fitpass-partner-app/find-sessions-quickly.webp`, crop: { left: 973, top: 0, width: 537, height: 783 }, x: 406, y: 150, width: 273, radius: 27 })),
]);
await save("abhiloans", await layers({ file: `${WORK}/abhiloans-onboarding/loan-type-choice.webp`, crop: { left: 423, top: 101, width: 1177, height: 719 }, x: 78, y: 84, width: 764, radius: 20 }));

const drawing = await sharp("public/drawings/ema.webp").resize({ height: DRAWING_HEIGHT }).toBuffer({ resolveWithObject: true });
await save("ema", [{ input: drawing.data, left: Math.round((PREVIEW_WIDTH - drawing.info.width) / 2), top: Math.round((PREVIEW_HEIGHT - DRAWING_HEIGHT) / 2) }]);
