/** Tic tac toe with the visitor, on a sheet of paper she puts on the page. The rules are in ./ticTacToe.ts, the sheet in ./board.ts. */
import type { Vec } from "@/lib/canvas";
import { colors } from "@/lib/colors";
import { lines } from "@/lib/cursorContent";
import { hand } from "@/lib/foley";
import { Board } from "./board";
import type { Director } from "./director";
import { readMemory, remember } from "./memory";
import { circle } from "./motion";
import { chooseMove, isFull, other, winningLine, winningMove, type Letter } from "./ticTacToe";
import type { Act } from "./types";

const say = lines.game;
const TURN_MS = 30_000;

const oneOf = <T,>(d: Director, from: readonly T[]): T => from[Math.floor(d.random() * from.length)];

function letterIn(board: Board, cell: number, letter: Letter): Vec[][] {
  if (letter === "x") return [[board.inCell(cell, 0.24, 0.24), board.inCell(cell, 0.76, 0.77)], [board.inCell(cell, 0.77, 0.23), board.inCell(cell, 0.23, 0.76)]];
  const { x, y } = board.inCell(cell);
  return [circle(x, y, board.size * 0.095, board.size * 0.098)];
}

/** The visitor's letter for a square chosen without drawing. Nobody's cursor moves. */
async function write(d: Director, board: Board, cell: number, letter: Letter) {
  for (const line of letterIn(board, cell, letter)) {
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
 * Until the visitor has put their letter in a free square. She works out what they drew, and asks again if it does not
 * say which square. Null if they do not play on.
 */
async function visitorTurn(d: Director, board: Board, letter: Letter | null): Promise<{ cell: number; letter: Letter } | null> {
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
    const { picked, ink } = board;
    const drawing = picked === null ? board.read() : { cell: picked, letter: null, dot: true };
    if (drawing === null) {
      if (++quiet < 2) await d.say(say.nudge, 0);
      continue;
    }
    quiet = 0;
    const problem = drawing === "outside" ? say.outside : drawing === "too big" ? say.tooBig : board.cells[drawing.cell] ? say.taken : null;
    if (problem || typeof drawing === "string") {
      await d.say(problem ?? say.outside, 300);
      if (ink.length) await d.erase(ink);
      await d.moveTo(board.beside);
      continue;
    }
    // The first thing they draw decides what they are.
    const theirs = letter ?? drawing.letter ?? "x";
    if (drawing.dot) {
      ink.forEach((m) => d.stage.removeMark(m.id));
      await write(d, board, drawing.cell, theirs);
    } else if (drawing.letter !== theirs) await d.say(drawing.letter ? say.wrongLetter : theirs === "x" ? say.scribbleX : say.scribbleO);
    else if (letter === null && theirs === "o") await d.say(say.youAreO);
    return { cell: drawing.cell, letter: theirs };
  }
  return null;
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
  const board = new Board(d.stage);
  d.stage.set({ board, following: false });
  hand.ready("chalk");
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
      const move = await visitorTurn(d, board, theirs);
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

async function play(d: Director) {
  for (let misses = 0.3; ; ) {
    const { games } = readMemory();
    const result = await round(d, (games.you + games.her + games.draw) % 2 === 0, misses);
    if (result === null) {
      await d.say(say.gone);
      break;
    }
    // Losing makes her look twice.
    misses = result === "you" ? 0.1 : 0.3;
    const { games: now } = remember((m) => ({ games: { ...m.games, [result]: m.games[result] + 1 } }));
    d.stage.set();
    await d.say(oneOf(d, say[result]));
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
  title: "Suggests tic tac toe",
  brief: "Get a little bored. Stop there: the question and the game come by themselves.",
  pages: "any",
  anchor: ["hero-cta", "work-subtitle", "about-title", "contact-title", "case:title"],
  async perform(d) {
    await d.think(1_200);
  },
  async after(d) {
    const answer = await d.ask(say.ask, [{ id: "yes", label: say.play }, { id: "no", label: say.no }]);
    if (answer === "yes") return play(d);
    if (answer === "no") await d.say(say.declined);
    d.hush();
  },
};

/** The visitor asked for it, in the menu behind her face. */
export const startGame: Act = { ...offerGame, id: "game-now", anchor: "visitor", perform: async () => {}, after: play };
