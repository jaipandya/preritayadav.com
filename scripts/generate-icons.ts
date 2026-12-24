/**
 * Makes the site's icons from one drawing: a hand drawn P on paper, with Prerita's cursor on it.
 * Run `bun scripts/generate-icons.ts` after changing it, and commit what it writes to `public/`.
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { colors } from "../lib/colors.ts";

const OUT = join(import.meta.dirname, "../public");

// On a 32 by 32 grid. Nothing is quite straight, like the rest of the sketch site.
const TILE =
  "M7.3 1.3C13 .8 20 .9 25.2 1.2C29 1.5 30.7 3.5 30.9 7C31.2 13 31.1 19 30.8 25C30.5 29 28.6 30.7 25 30.9C19 31.2 13 31.1 7 30.8C3.3 30.6 1.5 28.7 1.3 25C.9 19 1 13 1.3 7.2C1.5 3.5 3.5 1.6 7.3 1.3Z";
const LETTER = "M8.2 25C8.7 18.8 8 12.2 8.5 6.6C13.4 5.3 20.3 5.8 20.6 10.4C20.8 14.9 14.6 16.3 9.1 15.9";
const ARROW = "M0 0L4.3 13.6L7.1 8.3L12.8 5.9Z";

const letter = `<path d="${LETTER}" fill="none" stroke="${colors.ink}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`;
const arrow = `<path transform="translate(17.2 17.2) scale(.86)" d="${ARROW}" fill="${colors.prerita}" stroke="${colors.paper}" stroke-width="2" stroke-linejoin="round" paint-order="stroke"/>`;

const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>
`;

/** Browser tabs: a sheet of paper with an ink outline, clear on light and dark tabs. */
const tab = svg(`<path d="${TILE}" fill="${colors.paper}" stroke="${colors.ink}" stroke-width="1.6"/>${letter}${arrow}`);

/** Phones cut their own corners, so these are full squares, with the drawing inside the part every shape keeps. */
const square = (scale: number) => {
  const move = 16 - 16 * scale;
  return svg(`<rect width="32" height="32" fill="${colors.paper}"/><g transform="translate(${move} ${move}) scale(${scale})">${letter}${arrow}</g>`);
};

const png = (source: string, size: number) =>
  sharp(Buffer.from(source), { density: (72 * size) / 32 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** An .ico is a small table followed by the pictures. */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const table = Buffer.alloc(6 + 16 * images.length);
  table.writeUInt16LE(1, 2);
  table.writeUInt16LE(images.length, 4);
  let offset = table.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    table.writeUInt8(size, at);
    table.writeUInt8(size, at + 1);
    table.writeUInt16LE(1, at + 4);
    table.writeUInt16LE(32, at + 6);
    table.writeUInt32LE(data.length, at + 8);
    table.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([table, ...images.map((image) => image.data)]);
}

await writeFile(join(OUT, "icon.svg"), tab);
await writeFile(join(OUT, "favicon.ico"), ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(tab, size) })))));
await writeFile(join(OUT, "apple-touch-icon.png"), await png(square(0.86), 180));
await writeFile(join(OUT, "icon-192.png"), await png(tab, 192));
await writeFile(join(OUT, "icon-512.png"), await png(tab, 512));
await writeFile(join(OUT, "icon-maskable-512.png"), await png(square(0.72), 512));
