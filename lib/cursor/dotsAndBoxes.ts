/** Dots and boxes on three by three boxes: the rules, how Prerita plays, and which line a drawing is. No canvas in here. */
import type { Vec } from "@/lib/canvas";
import type { Random } from "./motion";

export type Who = "you" | "her";
/** Who drew each line: first the 12 across, row by row, then the 12 down, row by row. */
export type Drawn = Array<Who | null>;

const SIDE = 3;
export const BOXES = SIDE * SIDE;
const ACROSS = (SIDE + 1) * SIDE;
export const LINE_COUNT = ACROSS * 2;
export const noLines = (): Drawn => Array<Who | null>(LINE_COUNT).fill(null);

/** Where a line is, counted in dots from the top left. */
export function lineAt(line: number) {
  const across = line < ACROSS;
  const n = across ? line : line - ACROSS;
  const width = across ? SIDE : SIDE + 1;
  const from = { x: n % width, y: Math.floor(n / width) };
  return { across, from, to: { x: from.x + (across ? 1 : 0), y: from.y + (across ? 0 : 1) } };
}

/** The four lines around a box. */
export function linesOf(box: number): number[] {
  const x = box % SIDE;
  const y = Math.floor(box / SIDE);
  const left = ACROSS + y * (SIDE + 1) + x;
  return [y * SIDE + x, (y + 1) * SIDE + x, left, left + 1];
}

const boxesAt = Array.from({ length: LINE_COUNT }, (_, line) => Array.from({ length: BOXES }, (_, b) => b).filter((b) => linesOf(b).includes(line)));
const missing = (drawn: Drawn, box: number) => linesOf(box).filter((l) => !drawn[l]).length;

/** The boxes that `line` closes. */
export const closedBy = (drawn: Drawn, line: number) => (drawn[line] ? [] : boxesAt[line].filter((b) => missing(drawn, b) === 1));

/** How many boxes the other one can take, one after the other, once this line is there. */
export function gives(drawn: Drawn, line: number): number {
  const next = [...drawn];
  next[line] = "her";
  let taken = 0;
  for (;;) {
    const open = next.findIndex((_, l) => closedBy(next, l).length > 0);
    if (open < 0) return taken;
    taken += closedBy(next, open).length;
    next[open] = "you";
  }
}

/** She closes what she can, and otherwise gives away as little as possible. Now and then (`misses`) she does not look. */
export function chooseLine(drawn: Drawn, random: Random, misses = 0.15): number {
  const free = drawn.flatMap((who, line) => (who ? [] : [line]));
  const pick = (from: number[]) => from[Math.floor(random() * from.length)];
  const closing = free.filter((line) => closedBy(drawn, line).length > 0);
  if (closing.length) return pick(closing);
  if (random() < misses) return pick(free);
  const cost = new Map(free.map((line) => [line, gives(drawn, line)]));
  const least = Math.min(...cost.values());
  return pick(free.filter((line) => cost.get(line) === least));
}

export type LineDrawing = { line: number; dot: boolean } | "too long" | "unclear";

/** Which line the visitor drew between the dots of a grid of `size` with its corner at `origin`. Null if there is nothing. */
export function readLine(strokes: Vec[][], origin: Vec, size: number): LineDrawing | null {
  const points = strokes.flat();
  if (!points.length) return null;
  const step = size / SIDE;
  // In steps between dots.
  const at = points.map((p) => ({ x: (p.x - origin.x) / step, y: (p.y - origin.y) / step }));
  const xs = at.map((p) => p.x);
  const ys = at.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs);
  const h = Math.max(...ys) - Math.min(...ys);
  const middle = { x: Math.min(...xs) + w / 2, y: Math.min(...ys) + h / 2 };
  if (Math.max(w, h) > 1.65) return "too long";
  const dot = Math.max(w, h) < 0.15;
  // A line has a direction. A tap belongs to the nearest line.
  if (!dot && Math.min(w, h) > Math.max(w, h) * 0.6) return "unclear";
  const ranked = Array.from({ length: LINE_COUNT }, (_, line) => {
    const { across, from } = lineAt(line);
    const along = across ? middle.x - from.x - 0.5 : middle.y - from.y - 0.5;
    const off = across ? middle.y - from.y : middle.x - from.x;
    return { line, across, far: Math.hypot(Math.max(0, Math.abs(along) - (dot ? 0.5 : 0)), off) };
  })
    .filter((l) => dot || l.across === w > h)
    .sort((a, b) => a.far - b.far);
  const [first, second] = ranked;
  if (first.far > (dot ? 0.3 : 0.42) || second.far - first.far < 0.12) return "unclear";
  return { line: first.line, dot };
}
