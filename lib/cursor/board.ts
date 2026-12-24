/**
 * The sheet of paper for a game, and the visitor's pencil on it. What they draw here is not on the canvas: it is
 * not saved, undone or built. Drawn by components/cursor/GameBoard.tsx, played by ./game.ts and ./dotsGame.ts.
 */
import type { Vec } from "@/lib/canvas";
import { colors } from "@/lib/colors";
import type { Stage } from "./stage";
import type { Mark } from "./types";
import { noLines, type Drawn } from "./dotsAndBoxes";
import { emptyBoard, type Cells } from "./ticTacToe";

/** Around the squares, and under them for the names. In screen pixels, like the size of the sheet. */
export const PAD = 12;
export const FOOT = 34;
/** On a phone on its side the button goes beside the squares, so that they stay large enough to draw in. */
const SIDE = 62;
/** Room for what she says: beside the sheet, or under it on a narrow screen. */
const TALK_BESIDE = 262;
const TALK_UNDER = 104;
/** The toolbar over the bottom of the canvas, and her face in the corner. */
const TOOLBAR = 52;
const FACE = 48;

type Rect = { x: number; y: number; w: number; h: number };

/** Where the sheet goes on the screen: over as little as possible, with room for her next to it. */
export function placeSheet(view: { w: number; h: number }, shapes: Rect[]) {
  const wide = view.w >= 560;
  const bottom = view.h - TOOLBAR - 6;
  const room = wide ? bottom - 6 : bottom - FACE - TALK_UNDER;
  const low = wide && room < 260;
  const squares = Math.max(96, Math.min(230, view.w - 24 - 2 * PAD, room - 2 * PAD - (low ? 0 : FOOT)));
  const w = squares + 2 * PAD + (low ? SIDE : 0);
  const h = squares + 2 * PAD + (low ? 0 : FOOT);
  const [x0, x1] = wide ? [12, view.w - w - TALK_BESIDE] : [12, view.w - w - 12];
  const [y0, y1] = wide ? [6, bottom - h] : [FACE, bottom - TALK_UNDER - h];
  let best = { x: x0, y: y0, covers: Infinity };
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) {
    const x = Math.max(6, x0 + ((x1 - x0) * i) / 8);
    const y = Math.max(6, y0 + ((y1 - y0) * j) / 6);
    const covers = shapes.reduce((sum, s) => sum + Math.max(0, Math.min(x + w, s.x + s.w) - Math.max(x, s.x)) * Math.max(0, Math.min(y + h, s.y + s.h) - Math.max(y, s.y)), 0);
    if (covers < best.covers) best = { x, y, covers };
  }
  return { x: best.x, y: best.y, w, h, squares, wide, low };
}

export class Board {
  /** Tic tac toe. */
  readonly cells: Cells = emptyBoard();
  /** Dots and boxes. */
  readonly lines: Drawn = noLines();
  /** Shown under the game. */
  score = "";
  /** Whether what is drawn so far says enough, so there is no need to wait for more. */
  settled = () => false;
  /** It is the visitor's turn: the pencil draws. */
  open = false;
  /** They tried to draw when it was not. */
  hasty = false;
  /** Chosen with the keyboard. */
  picked: number | null = null;
  /** For screen readers. */
  news = "";
  /** The corner of the sheet, and of the first square, on the page. */
  readonly at: Vec;
  readonly origin: Vec;
  /** All squares together, on the page. */
  readonly size: number;
  readonly sheet: ReturnType<typeof placeSheet>;
  /** The zoom it was made for. */
  readonly zoom: number;

  private strokes: number[] = [];
  private current: Mark | null = null;
  private lastInk = 0;

  constructor(private readonly stage: Stage, readonly game: "letters" | "dots") {
    const { editor } = stage;
    const { width: w, height: h } = editor.getViewportScreenBounds();
    const camera = editor.getCamera();
    this.zoom = camera.z;
    const shapes = editor.getCurrentPageShapes().flatMap((shape) => {
      const bounds = editor.getShapeUtil(shape.type)?.getGeometry(shape).bounds;
      return bounds ? [{ ...stage.toScreen(shape), w: bounds.w * camera.z, h: bounds.h * camera.z }] : [];
    });
    this.sheet = placeSheet({ w, h }, shapes);
    const page = (x: number, y: number) => ({ x: x / camera.z - camera.x, y: y / camera.z - camera.y });
    this.at = page(this.sheet.x, this.sheet.y);
    this.origin = page(this.sheet.x + PAD, this.sheet.y + PAD);
    this.size = this.sheet.squares / camera.z;
  }

  /** Where she waits, so that she and what she says are not over the squares. */
  get beside(): Vec {
    const { w, h, wide } = this.sheet;
    const { x, y } = this.at;
    return wide ? { x: x + (w + 14) / this.zoom, y: y + (h * 0.35) / this.zoom } : { x: x + (w * 0.2) / this.zoom, y: y + (h + 4) / this.zoom };
  }

  /** A place in a square, from 0 to 1. */
  inCell(cell: number, fx = 0.5, fy = 0.5): Vec {
    const side = this.size / 3;
    return { x: this.origin.x + ((cell % 3) + fx) * side, y: this.origin.y + (Math.floor(cell / 3) + fy) * side };
  }

  // ─── The visitor's pencil ──────────────────────────────────

  down(point: Vec): boolean {
    if (!this.open) {
      this.hasty = true;
      return false;
    }
    this.current = this.stage.addMark({ points: [point], color: colors.you, width: 2.6 / this.zoom });
    this.strokes.push(this.current.id);
    return true;
  }

  move(point: Vec) {
    if (this.current) this.stage.extend(this.current, point);
  }

  up() {
    if (this.current) this.lastInk = performance.now();
    this.current = null;
  }

  pick(place: number) {
    if (this.open) this.picked = place;
    else this.hasty = true;
  }

  /** What is drawn in this turn. */
  get ink(): Mark[] {
    return this.stage.marks.filter((m) => this.strokes.includes(m.id));
  }

  /** The pencil is up for long enough. */
  get finished(): boolean {
    if (this.picked !== null) return true;
    if (this.current || !this.strokes.length) return false;
    const rest = performance.now() - this.lastInk;
    return rest > 1_500 || (rest > 450 && this.settled());
  }

  start() {
    this.strokes = [];
    this.picked = null;
    this.hasty = false;
    this.open = true;
  }

  stop() {
    this.up();
    this.open = false;
  }
}
