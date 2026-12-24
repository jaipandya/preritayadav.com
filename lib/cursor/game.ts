/**
 * Games with the visitor, on a sheet of paper she puts on the page (./board.ts): how they begin and end, and tic tac toe
 * (its rules are in ./ticTacToe.ts). Dots and boxes is in ./dotsGame.ts.
 */
import type { Vec } from "@/lib/canvas";
import { colors } from "@/lib/colors";
import { lines } from "@/lib/cursorContent";
import { hand } from "@/lib/foley";
import { Board } from "./board";
import type { Director } from "./director";
import { dotsRound } from "./dotsGame";
import { readMemory, remember } from "./memory";
import { circle } from "./motion";
import { chooseMove, isFull, other, winningLine, winningMove, readDrawing, type Drawing, type Letter } from "./ticTacToe";
import { oneOf, visitorDraws, writeForVisitor } from "./turns";
import type { Act } from "./types";

const say = lines.game;
function letterIn(board: Board, cell: number, letter: Letter): Vec[][] {
  if (letter === "x") return [[board.inCell(cell, 0.24, 0.24), board.inCell(cell, 0.76, 0.77)], [board.inCell(cell, 0.77, 0.23), board.inCell(cell, 0.23, 0.76)]];
  const { x, y } = board.inCell(cell);
  return [circle(x, y, board.size * 0.095, board.size * 0.098)];
}

/** Until the visitor has put their letter in a free square. She works out what they drew. Null if they do not play on. */
async function visitorTurn(d: Director, board: Board, letter: Letter | null, read: () => Drawing | null): Promise<{ cell: number; letter: Letter } | null> {
  const drawing = await visitorDraws(d, board, read, (r) => (r === "outside" ? say.outside : r === "too big" ? say.tooBig : board.cells[r.cell] ? say.taken : null));
  if (drawing === null || typeof drawing === "string") return null;
  // The first thing they draw decides what they are.
  const theirs = letter ?? drawing.letter ?? "x";
  if (drawing.dot) {
    board.ink.forEach((m) => d.stage.removeMark(m.id));
    await writeForVisitor(d, board, letterIn(board, drawing.cell, theirs));
  } else if (drawing.letter !== theirs) await d.say(drawing.letter ? say.wrongLetter : theirs === "x" ? say.scribbleX : say.scribbleO);
  else if (letter === null && theirs === "o") await d.say(say.youAreO);
  return { cell: drawing.cell, letter: theirs };
}

async function herTurn(d: Director, board: Board, hers: Letter, misses: number) {
  const threat = winningMove(board.cells, other(hers));
  const cell = chooseMove(board.cells, hers, d.random, misses);
  await d.pause(350, 1_100);
  // Sometimes over the wrong square first.
  if (board.cells.filter(Boolean).length > 2 && d.random() < 0.35) {
    const maybe = board.cells.findIndex((c, i) => !c && i !== cell);
    if (maybe >= 0) {
      await d.moveTo(board.inCell(maybe));
      await d.pause(300, 800);
    }
  }
  d.hush();
  await d.draw(letterIn(board, cell, hers), { color: colors.prerita, width: 2.6 / board.zoom, pace: 0.5 / board.zoom });
  board.cells[cell] = hers;
  board.news = say.herMove(Math.floor(cell / 3) + 1, (cell % 3) + 1);
  await d.moveTo(board.beside);
  if (threat === cell && !winningLine(board.cells) && d.random() < 0.6) await d.say(oneOf(d, say.blocked), 0);
}

type Result = "you" | "her" | "draw";

/** One game. Null if the visitor stopped playing. */
async function round(d: Director, visitorFirst: boolean, misses: number): Promise<Result | null> {
  d.stage.clear();
  const board = new Board(d.stage, "letters");
  const read = (): Drawing | null => (board.picked === null ? readDrawing(board.ink.map((m) => m.points), board.origin, board.size) : { cell: board.picked, letter: null, dot: true });
  board.settled = () => {
    const drawing = read();
    // An X has a second line, so one line alone gets more time.
    return typeof drawing === "object" && !!(drawing?.letter || drawing?.dot);
  };
  d.stage.set({ board, following: false });
  const at = (x: number, y: number) => ({ x: board.origin.x + board.size * x, y: board.origin.y + board.size * y });
  await d.draw(
    [[at(1 / 3, 0.02), at(0.335, 0.98)], [at(2 / 3, 0.01), at(0.662, 0.99)], [at(0.02, 0.335), at(0.98, 1 / 3)], [at(0.01, 0.664), at(0.99, 2 / 3)]],
    { width: 1.8 / board.zoom, pace: 0.9 / board.zoom }
  );
  await d.moveTo(board.beside);

  let theirs: Letter | null = visitorFirst ? null : "o";
  await d.say(visitorFirst ? say.start : say.iStart, 0);
  for (let turn = visitorFirst ? 0 : 1; ; turn++) {
    if (turn % 2 === 0) {
      const move = await visitorTurn(d, board, theirs, read);
      if (!move) return null;
      theirs = move.letter;
      board.cells[move.cell] = theirs;
      if (board.hasty) await d.say(say.hasty, 0);
    } else await herTurn(d, board, other(theirs ?? "o"), misses);
    d.stage.set();
    const row = winningLine(board.cells);
    if (!row && !isFull(board.cells)) {
      if (turn === 1 && !visitorFirst) await d.say(say.yourO, 0);
      continue;
    }
    d.hush();
    const winner: Result = row ? (board.cells[row[0]] === theirs ? "you" : "her") : "draw";
    board.news = say[winner][0];
    if (row) {
      await d.pause(250, 500);
      await d.draw([[board.inCell(row[0]), board.inCell(row[2])]], { width: 3 / board.zoom, pace: 0.8 / board.zoom });
      await d.moveTo(board.beside);
    }
    return winner;
  }
}

export type Game = "letters" | "dots";

async function play(d: Director, game: Game) {
  hand.ready("chalk");
  const text = game === "dots" ? lines.dots : say;
  for (let misses = 0.3; ; ) {
    const before = readMemory()[game];
    const visitorFirst = (before.you + before.her + before.draw) % 2 === 0;
    const result = game === "dots" ? await dotsRound(d, visitorFirst, misses) : await round(d, visitorFirst, misses);
    if (result === null) {
      await d.say(say.gone);
      break;
    }
    // Losing makes her look twice.
    misses = result === "you" ? 0.1 : 0.3;
    const now = remember((m) => ({ [game]: { ...m[game], [result]: m[game][result] + 1 } }))[game];
    d.stage.set();
    await d.say(oneOf(d, result === "draw" ? say.draw : text[result]));
    if (now.you + now.her > 1) await d.say(say.score(now.you, now.her));
    const again = await d.ask(say.again, [{ id: "yes", label: say.yes }, { id: "no", label: say.enough }], 25_000);
    if (again !== "yes") {
      if (again === "no") await d.say(say.bye);
      break;
    }
  }
  d.hush();
}

/** She suggests a game, now and then. */
export const offerGame: Act = {
  id: "moment-game",
  kind: "moment",
  title: "Suggests a game",
  brief: "Get a little bored. Stop there: the question and the game come by themselves.",
  pages: "any",
  anchor: ["hero-cta", "work-subtitle", "about-title", "contact-title", "case:title"],
  async perform(d) {
    await d.think(1_200);
  },
  async after(d) {
    const answer = await d.ask(say.ask, [{ id: "letters", label: say.label }, { id: "dots", label: lines.dots.label }, { id: "no", label: say.no }]);
    if (answer === "letters" || answer === "dots") return play(d, answer);
    if (answer === "no") await d.say(say.declined);
    d.hush();
  },
};

/** The visitor asked for it, in the menu behind her face. */
const start = (game: Game): Act => ({ ...offerGame, id: `game-${game}`, anchor: "visitor", perform: async () => {}, after: (d) => play(d, game) });
export const startGame: Record<Game, Act> = { letters: start("letters"), dots: start("dots") };
