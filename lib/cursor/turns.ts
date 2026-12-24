/** What every game on the sheet needs: waiting for the visitor to draw something that counts, and drawing for them. */
import type { Vec } from "@/lib/canvas";
import { colors } from "@/lib/colors";
import { lines } from "@/lib/cursorContent";
import { hand } from "@/lib/foley";
import type { Board } from "./board";
import type { Director } from "./director";

const TURN_MS = 30_000;

export const oneOf = <T,>(d: Director, from: readonly T[]): T => from[Math.floor(d.random() * from.length)];

/** Lines in the visitor's colour, for something they chose without drawing it. Nobody's cursor moves. */
export async function writeForVisitor(d: Director, board: Board, strokes: Vec[][]) {
  for (const line of strokes) {
    const [from, to] = line;
    const points = line.length > 2 ? line : Array.from({ length: 9 }, (_, i) => ({ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }));
    const mark = d.stage.addMark({ points: [points[0]], color: colors.you, width: 2.6 / board.zoom });
    for (const point of points.slice(1)) {
      await d.wait(8);
      d.stage.extend(mark, point);
    }
  }
}

/**
 * Until the visitor has drawn something without a `problem`. If there is one she says so, rubs it out and lets them try
 * again. Null if they do not play on.
 */
export async function visitorDraws<T>(d: Director, board: Board, read: () => T | null, problem: (drawing: T) => string | null): Promise<T | null> {
  for (let quiet = 0; quiet < 2; ) {
    board.start();
    d.stage.set();
    try {
      await d.watch(TURN_MS, { done: () => board.finished });
    } finally {
      board.stop();
      hand.up();
    }
    d.stage.set();
    const drawing = read();
    if (drawing === null) {
      if (++quiet < 2) await d.say(lines.game.nudge, 0);
      continue;
    }
    quiet = 0;
    const wrong = problem(drawing);
    if (wrong === null) return drawing;
    const { ink } = board;
    await d.say(wrong, 300);
    if (ink.length) await d.erase(ink);
    await d.moveTo(board.beside);
  }
  return null;
}
