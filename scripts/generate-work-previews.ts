/**
 * Makes the pictures the built site shows of each project (public/rendered/generated/preview-*.webp), and the cut-out of
 * the desk drawing on its home page (desk-cutout.webp). Everything is see-through, so each style puts its own colour behind.
 * A preview is a crop of a case study screenshot, or the pencil drawing of a project without screenshots.
 * Run it by hand after a screenshot or drawing changes: `bun scripts/generate-work-previews.ts`.
 */
import sharp, { type OverlayOptions } from "sharp";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH } from "../components/rendered/workPreviews.ts";

const WORK = "public/work";
const OUT = "public/rendered/generated";
/** Positions below are for a panel of 780 by 600. */
const SCALE = PREVIEW_WIDTH / 780;
const DRAWING_WIDTH = 520;
const DRAWING_HEIGHT = 430;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

type Crop = { left: number; top: number; width: number; height: number };
type Screen = { file: string; crop: Crop; x: number; y: number; width: number; radius: number };

const rounded = (w: number, h: number, r: number, attrs: string) => `<rect width="${w}" height="${h}" rx="${r}" ${attrs}/>`;

/** A screen with round corners, a hairline and a soft shadow. Whatever falls outside the panel is cut off. */
async function layers(screen: Screen): Promise<OverlayOptions[]> {
  const { file, crop } = screen;
  const [x, y, width, radius] = [screen.x, screen.y, screen.width, screen.radius].map((n) => Math.round(n * SCALE));
  const height = Math.round((crop.height / crop.width) * width);
  const w = Math.min(width, PREVIEW_WIDTH - x);
  const h = Math.min(height, PREVIEW_HEIGHT - y);
  const mask = Buffer.from(`<svg width="${width}" height="${height}">${rounded(width, height, radius, "")}</svg>`);
  const picture = await sharp(file).extract(crop).resize(width, height).flatten({ background: "#fff" }).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const under = `<svg width="${PREVIEW_WIDTH}" height="${PREVIEW_HEIGHT}"><defs><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${22 * SCALE}"/></filter></defs>
    <g transform="translate(${x} ${y + 16 * SCALE})">${rounded(width, height, radius, 'fill="#000" fill-opacity=".09" filter="url(#s)"')}</g>
    <g transform="translate(${x - 1} ${y - 1})">${rounded(width + 2, height + 2, radius + 1, 'fill="#000" fill-opacity=".1"')}</g></svg>`;
  return [
    { input: Buffer.from(under), left: 0, top: 0 },
    { input: await sharp(picture).extract({ left: 0, top: 0, width: w, height: h }).toBuffer(), left: x, top: y },
  ];
}

async function save(name: string, overlays: OverlayOptions[]) {
  await sharp({ create: { width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, channels: 4, background: CLEAR } })
    .composite(overlays)
    .webp({ quality: 88 })
    .toFile(`${OUT}/preview-${name}.webp`);
}

async function saveDrawing(name: string) {
  const drawing = await sharp(`public/drawings/${name}.webp`)
    .resize({ width: DRAWING_WIDTH * SCALE, height: DRAWING_HEIGHT * SCALE, fit: "inside" })
    .toBuffer({ resolveWithObject: true });
  const { width, height } = drawing.info;
  await save(name, [{ input: drawing.data, left: Math.round((PREVIEW_WIDTH - width) / 2), top: Math.round((PREVIEW_HEIGHT - height) / 2) }]);
}

/** A desktop app running off the right edge, like the slides it comes from. */
const desktop = (file: string, crop: Crop) => layers({ file: `${WORK}/${file}`, crop, x: 78, y: 84, width: 764, radius: 20 });

/**
 * The drawing with paper inside its outline, so it stands out on a flat colour. The outside is whatever can be reached
 * from the edge of the picture once small gaps in the pencil lines are closed; the rest is paper.
 */
async function cutout(name: string, gap = 5) {
  const { data, info } = await sharp(`public/drawings/${name}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pad = gap + 2;
  const [w, h] = [info.width + pad * 2, info.height + pad * 2];
  /** Grows (or, on the inverse, shrinks) a mask by `gap` pixels. */
  const grow = (from: Uint8Array) => {
    const to = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!from[y * w + x]) continue;
      for (let dy = -gap; dy <= gap; dy++) for (let dx = -gap; dx <= gap; dx++) {
        if (dx * dx + dy * dy > gap * gap) continue;
        const [nx, ny] = [x + dx, y + dy];
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) to[ny * w + nx] = 1;
      }
    }
    return to;
  };
  const ink = new Uint8Array(w * h);
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 70) ink[(y + pad) * w + x + pad] = 1;
  const walls = grow(ink);
  const outside = new Uint8Array(w * h);
  const queue = [0];
  outside[0] = 1;
  while (queue.length) {
    const at = queue.pop()!;
    const [x, y] = [at % w, Math.floor(at / w)];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const next = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || outside[next] || walls[next]) continue;
      outside[next] = 1;
      queue.push(next);
    }
  }
  const around = grow(outside);
  const paper = Buffer.alloc(info.width * info.height * 4, 255);
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) paper[(y * info.width + x) * 4 + 3] = around[(y + pad) * w + x + pad] ? 0 : 255;
  const soft = await sharp(paper, { raw: { width: info.width, height: info.height, channels: 4 } }).blur(0.7).png().toBuffer();
  await sharp(soft).composite([{ input: `public/drawings/${name}.webp` }]).webp({ quality: 90 }).toFile(`${OUT}/${name}-cutout.webp`);
}

await Promise.all([
  Promise.all([
    layers({ file: `${WORK}/fitpass-partner-app/clearer-view-of-the-day.webp`, crop: { left: 589, top: 66, width: 459, height: 754 }, x: 101, y: 78, width: 273, radius: 27 }),
    layers({ file: `${WORK}/fitpass-partner-app/find-sessions-quickly.webp`, crop: { left: 973, top: 0, width: 537, height: 783 }, x: 406, y: 150, width: 273, radius: 27 }),
  ]).then((screens) => save("fitpass", screens.flat())),
  desktop("abhiloans-onboarding/loan-type-choice.webp", { left: 423, top: 101, width: 1177, height: 719 }).then((l) => save("abhiloans", l)),
  desktop("epic-explore/browse-by-characters.webp", { left: 465, top: 89, width: 1135, height: 720 }).then((l) => save("epic", l)),
  desktop("super-teacher-fees/batch-overview.webp", { left: 514, top: 74, width: 1086, height: 740 }).then((l) => save("superteacher", l)),
  desktop("zkagi-landing/hero-section.webp", { left: 541, top: 128, width: 1059, height: 700 }).then((l) => save("zkagi", l)),
  desktop("toppr-mentor-dashboard/student-snapshot.webp", { left: 541, top: 74, width: 1059, height: 745 }).then((l) => save("toppr", l)),
  // No screenshots: confidential, or the thing itself is on screen. They get the drawing from the sketch.
  ...["ema", "portfolio", "birdtab"].map(saveDrawing),
  cutout("desk"),
]);
