/** Dots and boxes with the visitor. The rules are in ./dotsAndBoxes.ts, the sheet in ./board.ts, what all games share in ./game.ts. */
import type { Vec } from "@/lib/canvas";
import { colors } from "@/lib/colors";
import { lines } from "@/lib/cursorContent";
import { Board } from "./board";
import type { Director } from "./director";
import { BOXES, chooseLine, closedBy, gives, lineAt, readLine, type LineDrawing, type Who } from "./dotsAndBoxes";
import { oneOf, visitorDraws, writeForVisitor } from "./turns";

const say = lines.dots;

const dotAt = (board: Board, { x, y }: Vec): Vec => ({ x: board.origin.x + (x * board.size) / 3, y: board.origin.y + (y * board.size) / 3 });

const strokeOf = (board: Board, line: number): Vec[] => {
  const { from, to } = lineAt(line);
  return [dotAt(board, from), dotAt(board, to)];
};

/** A P for Prerita, a Y for you. */
function initial(board: Board, box: number, who: Who): Vec[][] {
  const at = (fx: number, fy: number) => board.inCell(box, fx, fy);
  return who === "her"
    ? [[at(0.38, 0.74), at(0.39, 0.28), at(0.56, 0.27), at(0.65, 0.38), at(0.56, 0.5), at(0.4, 0.52)]]
    : [[at(0.34, 0.28), at(0.5, 0.5), at(0.66, 0.27)], [at(0.5, 0.5), at(0.49, 0.75)]];
}

/** One game. Null if the visitor stopped playing. There is always a winner: nine boxes. */
export async function dotsRound(d: Director, visitorFirst: boolean, misses: number): Promise<Who | null> {
  d.stage.clear();
  const board = new Board(d.stage, "dots");
  const score = { you: 0, her: 0 };
  const drawn = board.lines;
  const read = (): LineDrawing | null => (board.picked === null ? readLine(board.ink.map((m) => m.points), board.origin, board.size) : { line: board.picked, dot: true });
  board.settled = () => typeof read() === "object";
  board.score = say.count(0, 0);
  d.stage.set({ board, following: false });
  await d.dots([0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((x) => dotAt(board, { x, y }))), 7 / board.zoom);
  await d.moveTo(board.beside);
  await d.say(visitorFirst ? say.start : say.iStart, 0);

  /** Puts the line down and writes in the boxes it closed. Whether there were any. */
  const take = async (line: number, who: Who) => {
    const closed = closedBy(drawn, line);
    drawn[line] = who;
    score[who] += closed.length;
    board.score = say.count(score.you, score.her);
    board.news = `${say.placed(who, closed.length)} ${board.score}`;
    d.stage.set();
    for (const box of closed) {
      if (who === "you") await writeForVisitor(d, board, initial(board, box, who));
      else await d.draw(initial(board, box, who), { color: colors.prerita, width: 2.6 / board.zoom, pace: 0.7 / board.zoom });
    }
    return closed.length > 0;
  };

  let who: Who = visitorFirst ? "you" : "her";
  while (score.you + score.her < BOXES) {
    if (who === "you") {
      const drawing = await visitorDraws(d, board, read, (r) => (r === "too long" ? say.tooLong : r === "unclear" ? say.unclear : drawn[r.line] ? say.taken : null));
      if (drawing === null || typeof drawing === "string") return null;
      if (drawing.dot) {
        board.ink.forEach((m) => d.stage.removeMark(m.id));
        await writeForVisitor(d, board, [strokeOf(board, drawing.line)]);
      }
      const again = await take(drawing.line, "you");
      if (board.hasty) await d.say(lines.game.hasty, 0);
      if (again) {
        if (score.you + score.her < BOXES && d.random() < 0.5) await d.say(oneOf(d, say.youClosed), 0);
        continue;
      }
      who = "her";
    } else {
      const line = chooseLine(drawn, d.random, misses);
      const closes = closedBy(drawn, line).length > 0;
      const giving = closes ? 0 : gives(drawn, line);
      await d.pause(closes ? 150 : 300, closes ? 350 : 900);
      d.hush();
      await d.draw([strokeOf(board, line)], { color: colors.prerita, width: 2.6 / board.zoom, pace: 0.55 / board.zoom });
      if (await take(line, "her")) continue;
      await d.moveTo(board.beside);
      if (giving && d.random() < 0.6) await d.say(oneOf(d, say.giving), 0);
      who = "you";
    }
  }
  await d.moveTo(board.beside);
  return score.you > score.her ? "you" : "her";
}
