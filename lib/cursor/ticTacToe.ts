/** Tic tac toe: the rules, how Prerita plays, and what a drawing on the board means. No canvas in here. */
import type { Vec } from "@/lib/canvas";
import type { Random } from "./motion";

export type Letter = "x" | "o";
/** Nine squares, row by row. */
export type Cells = Array<Letter | null>;

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export const other = (letter: Letter): Letter => (letter === "x" ? "o" : "x");
export const emptyBoard = (): Cells => Array<Letter | null>(9).fill(null);
const free = (cells: Cells) => cells.flatMap((c, i) => (c ? [] : [i]));

/** The three squares in a row, if someone has them. */
export const winningLine = (cells: Cells) => LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) ?? null;
export const isFull = (cells: Cells) => cells.every(Boolean);

/** The square that completes a row for `letter`. */
export const winningMove = (cells: Cells, letter: Letter) =>
  free(cells).find((i) => winningLine(cells.map((c, j) => (j === i ? letter : c)))) ?? null;

/** She plays like a person: takes a win, mostly sees a threat (`misses` is how often she does not), likes the middle and the corners. */
export function chooseMove(cells: Cells, hers: Letter, random: Random, misses = 0.25): number {
  const win = winningMove(cells, hers);
  if (win !== null) return win;
  const threat = winningMove(cells, other(hers));
  if (threat !== null && random() >= misses) return threat;
  const open = free(cells);
  if (open.includes(4) && random() < 0.7) return 4;
  const corners = open.filter((i) => i % 2 === 0 && i !== 4);
  const from = corners.length && random() < 0.75 ? corners : open;
  return from[Math.floor(random() * from.length)];
}

export type Drawing =
  /** `letter` is null for something that is neither, such as a single line. */
  | { cell: number; letter: Letter | null; dot: boolean }
  | "outside"
  | "too big";

/** Points at equal distances along a line, so that a slow hand does not count for more. */
function evenly(points: Vec[], step: number): Vec[] {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step);
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

/** What the visitor drew on a board of `size` with its corner at `origin`. Null if there is nothing. */
export function readDrawing(strokes: Vec[][], origin: Vec, size: number): Drawing | null {
  const drawn = strokes.filter((s) => s.length);
  if (!drawn.length) return null;
  const cell = size / 3;
  const all = drawn.flat();
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = right - left;
  const h = bottom - top;
  if (Math.max(w, h) > cell * 1.6) return "too big";
  const center = { x: left + w / 2, y: top + h / 2 };
  const column = Math.floor((center.x - origin.x) / cell);
  const row = Math.floor((center.y - origin.y) / cell);
  if (column < 0 || column > 2 || row < 0 || row > 2) return "outside";
  const at = row * 3 + column;
  if (Math.max(w, h) < cell * 0.14) return { cell: at, letter: null, dot: true };

  // Seen from its middle: an O goes all the way round and leaves the middle empty, an X has four arms that meet there.
  const around = new Set<number>();
  const arms = new Set<string>();
  let middle = 0;
  const points = drawn.flatMap((s) => evenly(s, cell / 40));
  for (const p of points) {
    // As if it were as wide as it is high, but a flat line stays flat.
    const x = (p.x - center.x) / (Math.max(w, h * 0.35) / 2);
    const y = (p.y - center.y) / (Math.max(h, w * 0.35) / 2);
    const far = Math.hypot(x, y);
    if (far < 0.3) middle++;
    else around.add(Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * 12) % 12);
    // Well into a corner: a crooked line is a little on both sides of itself too.
    if (Math.abs(x) > 0.4 && Math.abs(y) > 0.4) arms.add(`${x > 0} ${y > 0}`);
  }
  const crossing = middle / points.length > 0.06;
  if (!crossing && around.size >= 10) return { cell: at, letter: "o", dot: false };
  if (crossing && arms.size === 4) return { cell: at, letter: "x", dot: false };
  return { cell: at, letter: null, dot: false };
}
