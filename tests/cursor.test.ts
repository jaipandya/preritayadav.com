/** Prerita's cursor (lib/cursor): the state chart, how she moves and types, what she remembers, what she notices. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { EVENTS, Machine, STATES, TABLE, chart, type Event, type State } from "../lib/cursor/machine";
import { BACKSPACE, circle, longestPause, planMove, planStroke, planTyping, randomFrom } from "../lib/cursor/motion";
import { placeTag } from "../lib/cursor/place";
import { placeSheet } from "../lib/cursor/board";
import { chooseMove, emptyBoard, isFull, other, readDrawing, winningLine, winningMove, type Cells, type Letter } from "../lib/cursor/ticTacToe";
import { nextByChance, nextInOrder, parseMemory } from "../lib/cursor/memory";
import { compare } from "../lib/cursor/observer";
import { difference } from "../lib/cursor/recorder";
import { scenes } from "../lib/cursor/scenes";
import { BOXES, LINE_COUNT, chooseLine, closedBy, lineAt, linesOf, noLines, readLine } from "../lib/cursor/dotsAndBoxes";
import { offerGame } from "../lib/cursor/game";
import { ANSWERS, DID, answers, answersChart, answersTo, whatChanged } from "../lib/cursor/answers";
import { moments } from "../lib/cursor/moments";
import { reactions } from "../lib/cursor/reactions";
import { pageKind } from "../lib/cursor/types";
import * as content from "../lib/cursorContent";
import type { AnyShape } from "../lib/canvas";

describe("state chart", () => {
  /** Follow events from `off`. */
  const after = (...events: Event[]) => {
    const machine = new Machine();
    events.forEach((e) => machine.send(e));
    return machine.state;
  };
  const working: Event[] = ["allow", "arrive", "arrived", "perform"];

  test("every state has an answer for every event", () => {
    for (const state of STATES) expect(Object.keys(TABLE[state]).sort()).toEqual([...EVENTS].sort());
  });

  test("she can be sent away from everywhere", () => {
    for (const state of STATES) if (state !== "off") expect(TABLE[state].forbid).toBe("off");
  });

  test("every state can be reached, and from every state she can get back to resting", () => {
    const next = (s: State) => [...new Set(EVENTS.map((e) => TABLE[s][e]).flatMap((n) => (n === "-" ? [] : n === "back" ? (["resting", "performing"] as State[]) : [n])))];
    const reach = (from: State) => {
      const found = new Set<State>([from]);
      for (const s of found) next(s).forEach((n) => found.add(n));
      return found;
    };
    expect(reach("off").size).toBe(STATES.length);
    for (const state of STATES) expect(reach(state).has("resting")).toBe(true);
  });

  test("a grabbed shape or Reset ends anything in progress", () => {
    for (const state of ["performing", "reacting", "asking", "watching"] as const) {
      expect([TABLE[state].takeover, TABLE[state].reset]).toEqual(["resting", "resting"]);
    }
  });

  test("after a reaction she goes back to what she was doing", () => {
    expect(after(...working, "react", "reacted")).toBe("performing");
    expect(after("allow", "arrive", "arrived", "react", "reacted")).toBe("resting");
  });

  test("a question is never interrupted by a reaction", () => {
    expect(after(...working, "ask", "react")).toBe("asking");
    expect(after(...working, "watch", "react")).toBe("watching");
  });

  test("the drawing in the docs is this chart", () => {
    expect(readFileSync("docs/prerita-cursor.md", "utf8")).toContain("```mermaid\n" + chart() + "\n```");
  });
});

describe("hand", () => {
  test("a movement ends exactly on its target, whatever happens on the way", () => {
    for (let seed = 0; seed < 300; seed++) {
      const random = randomFrom(seed);
      const to = { x: random() * 900, y: random() * 900 };
      const move = planMove({ x: 0, y: 0 }, to, random);
      expect(move.at(move.ms)).toEqual(to);
      expect(move.ms).toBeLessThan(2_200);
      for (let t = 0; t <= move.ms; t += 40) expect(Number.isFinite(move.at(t).x + move.at(t).y)).toBe(true);
    }
  });

  test("typing ends with the right text, and sometimes goes wrong on the way", () => {
    const text = "I make complicated things feel obvious.\nReally";
    let mistakes = 0;
    for (let seed = 0; seed < 300; seed++) {
      let typed = "";
      for (const { key, wait } of planTyping(text, randomFrom(seed))) {
        expect(wait).toBeGreaterThan(0);
        if (key === BACKSPACE) mistakes++;
        typed = key === BACKSPACE ? typed.slice(0, -1) : typed + key;
      }
      expect(typed).toBe(text);
    }
    expect(mistakes).toBeGreaterThan(50);
  });

  test("a stroke starts and ends where it should", () => {
    const line = circle(50, 50, 20);
    const points = planStroke(line, randomFrom(1));
    expect(points.at(-1)).toEqual(line.at(-1)!);
    expect(points.length).toBeGreaterThan(line.length);
  });

  test("finds where the visitor stopped", () => {
    const moving = Array.from({ length: 20 }, (_, i) => ({ x: i * 60, y: 0, at: i * 50 }));
    expect(longestPause(moving)).toBeNull();
    const stopped = [...moving, ...Array.from({ length: 30 }, (_, i) => ({ x: 1300, y: 4, at: 1000 + i * 50 }))];
    expect(longestPause(stopped)).toEqual({ point: { x: 1300, y: 4 }, ms: 1450 });
    expect(longestPause([])).toBeNull();
  });
});

test("what she says is always on the canvas in full, on every screen", () => {
  // Small phone, phone, phone on its side, tablet, desktop: the canvas in them.
  for (const [w, h] of [[256, 430], [326, 700], [780, 226], [756, 1030], [838, 740]]) {
    for (const tag of [{ w: 80, h: 24 }, { w: 200, h: 130 }, { w: 230, h: 160 }]) {
      for (let x = 0; x <= w; x += 13) for (let y = 0; y <= h; y += 13) {
        for (const sheet of [false, true]) {
          const { left, top } = placeTag({ x, y }, tag, { w, h }, true, sheet);
          expect(x + left).toBeGreaterThanOrEqual(6);
          expect(x + left + tag.w).toBeLessThanOrEqual(w);
          expect(y + top).toBeGreaterThanOrEqual(6);
          expect(y + top + tag.h).toBeLessThanOrEqual(h - 52);
        }
      }
    }
  }
});

describe("tic tac toe", () => {
  const origin = { x: 200, y: 100 };
  const size = 240;
  /** Draws in a square like a hand: off the middle, not straight, and not the same twice. */
  const hand = (cell: number, seed: number) => {
    const random = randomFrom(seed);
    const off = () => (random() - 0.5) * 12;
    const c = { x: origin.x + ((cell % 3) + 0.5) * 80 + off(), y: origin.y + (Math.floor(cell / 3) + 0.5) * 80 + off() };
    const r = 16 + random() * 18;
    const line = (ax: number, ay: number, bx: number, by: number) => planStroke([{ x: c.x + ax * r + off() / 3, y: c.y + ay * r + off() / 3 }, { x: c.x + bx * r + off() / 3, y: c.y + by * r + off() / 3 }], random);
    return {
      x: [line(-1, -1, 1, 1), line(1, -1, -1, 1)],
      // Without lifting the pencil.
      loopX: [[...line(-1, -1, 1, 1), ...line(1, 1, 1, -1), ...line(1, -1, -1, 1)]],
      o: [planStroke(circle(c.x, c.y, r, r * (0.8 + random() * 0.4)), random)],
      line: [line(-1, -1, 1, 1)],
      flat: [line(-1, 0, 1, 0)],
      dot: [[c, { x: c.x + 1, y: c.y }]],
    };
  };

  test("reads an X, an O, half an X and a tap in the right square, however shaky", () => {
    for (let seed = 1; seed <= 900; seed++) {
      const cell = seed % 9;
      const drawn = hand(cell, seed);
      const read = (strokes: { x: number; y: number }[][]) => readDrawing(strokes, origin, size);
      expect(read(drawn.x)).toEqual({ cell, letter: "x", dot: false });
      expect(read(drawn.loopX)).toEqual({ cell, letter: "x", dot: false });
      expect(read(drawn.o)).toEqual({ cell, letter: "o", dot: false });
      expect(read(drawn.line)).toEqual({ cell, letter: null, dot: false });
      expect(read(drawn.flat)).toEqual({ cell, letter: null, dot: false });
      expect(read(drawn.dot)).toEqual({ cell, letter: null, dot: true });
    }
  });

  test("asks again when a drawing does not say which square", () => {
    expect(readDrawing([], origin, size)).toBeNull();
    expect(readDrawing([[{ x: 210, y: 110 }, { x: 430, y: 330 }]], origin, size)).toBe("too big");
    expect(readDrawing([[{ x: 100, y: 110 }, { x: 130, y: 140 }]], origin, size)).toBe("outside");
  });

  test("every game ends, she only takes free squares, always takes a win, and can be beaten", () => {
    const wins = { x: 0, o: 0, none: 0 };
    for (let seed = 0; seed < 2_000; seed++) {
      const random = randomFrom(seed);
      const cells: Cells = emptyBoard();
      let turn: Letter = seed % 2 ? "x" : "o";
      while (!winningLine(cells) && !isFull(cells)) {
        const win = winningMove(cells, turn);
        // The visitor (x) sees everything.
        const cell = chooseMove(cells, turn, random, turn === "x" ? 0 : 0.3);
        expect(cells[cell]).toBeNull();
        if (win !== null) expect(winningLine(cells.map((c, i) => (i === cell ? turn : c)))).not.toBeNull();
        cells[cell] = turn;
        turn = other(turn);
      }
      const row = winningLine(cells);
      wins[row ? cells[row[0]]! : "none"]++;
    }
    expect(wins.x).toBeGreaterThan(wins.o);
    expect(Math.min(wins.o, wins.none)).toBeGreaterThan(50);
  });

  test("the sheet fits on every screen, with room for her beside or under it", () => {
    for (const [w, h] of [[256, 430], [326, 700], [780, 226], [756, 1030], [838, 740]]) {
      for (const shapes of [[], [{ x: 0, y: 0, w: 300, h: 200 }], [{ x: 100, y: 100, w: 900, h: 2_000 }]]) {
        const sheet = placeSheet({ w, h }, shapes);
        expect(sheet.squares / 3).toBeGreaterThanOrEqual(42);
        expect(Math.min(sheet.x, sheet.y)).toBeGreaterThanOrEqual(6);
        expect(sheet.y + sheet.h).toBeLessThanOrEqual(h - 52);
        if (sheet.wide) expect(w - sheet.x - sheet.w).toBeGreaterThanOrEqual(255);
        else expect(h - 52 - sheet.y - sheet.h).toBeGreaterThanOrEqual(100);
      }
    }
  });
});

describe("dots and boxes", () => {
  const origin = { x: 50, y: 80 };
  const size = 240;
  const dot = ({ x, y }: { x: number; y: number }) => ({ x: origin.x + x * 80, y: origin.y + y * 80 });

  test("every box has four lines, and every line belongs to one box or two", () => {
    const uses = Array.from({ length: BOXES }, (_, b) => linesOf(b)).flat();
    for (let line = 0; line < LINE_COUNT; line++) expect([1, 2]).toContain(uses.filter((l) => l === line).length);
    expect(uses.length).toBe(36);
  });

  test("reads which line was drawn, in either direction, crooked, short, a little long, or tapped", () => {
    for (let seed = 0; seed < 1_200; seed++) {
      const random = randomFrom(seed);
      const line = seed % LINE_COUNT;
      const { from, to } = lineAt(line);
      const [a, b] = random() < 0.5 ? [dot(from), dot(to)] : [dot(to), dot(from)];
      const off = () => (random() - 0.5) * 26;
      const read = (points: { x: number; y: number }[]) => readLine([points], origin, size);
      expect(read(planStroke([{ x: a.x + off(), y: a.y + off() }, { x: b.x + off(), y: b.y + off() }], random))).toEqual({ line, dot: false });
      const part = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      expect(read(planStroke([part(0.25), part(0.7)], random))).toEqual({ line, dot: false });
      expect(read(planStroke([part(-0.2), part(1.2)], random))).toEqual({ line, dot: false });
      expect(read([part(0.4 + random() * 0.2)])).toEqual({ line, dot: true });
    }
  });

  test("asks again when a drawing is not one line", () => {
    const read = (...points: number[][]) => readLine([points.map(([x, y]) => dot({ x, y }))], origin, size);
    expect(readLine([], origin, size)).toBeNull();
    expect(read([0, 0], [1, 1])).toBe("unclear");
    expect(read([0, 0], [1, 0], [2, 0])).toBe("too long");
    // On a dot, or in the middle of a box.
    expect(read([1, 1])).toBe("unclear");
    expect(read([0.5, 0.5])).toBe("unclear");
  });

  test("every game ends with all nine boxes taken, she only draws free lines, and can be beaten", () => {
    const wins = { you: 0, her: 0 };
    for (let seed = 0; seed < 400; seed++) {
      const random = randomFrom(seed);
      const drawn = noLines();
      const score = { you: 0, her: 0 };
      let who: "you" | "her" = seed % 2 ? "you" : "her";
      for (let left = LINE_COUNT; left > 0; left--) {
        const could = drawn.some((_, l) => closedBy(drawn, l).length > 0);
        const line = chooseLine(drawn, random, who === "you" ? 0 : 0.15);
        expect(drawn[line]).toBeNull();
        const closed = closedBy(drawn, line).length;
        if (could) expect(closed).toBeGreaterThan(0);
        drawn[line] = who;
        score[who] += closed;
        if (!closed) who = who === "you" ? "her" : "you";
      }
      expect(score.you + score.her).toBe(BOXES);
      wins[score.you > score.her ? "you" : "her"]++;
    }
    expect(Math.min(wins.you, wins.her)).toBeGreaterThan(100);
  });
});

describe("memory", () => {
  test("anything unreadable is a first visit", () => {
    for (const raw of [null, "", "{", "null", "3", "[]", '{"visits":"x","seen":4,"test":1}']) expect(parseMemory(raw)).toMatchObject({ visits: 0, seen: [] });
  });

  test("keeps the score from when there was one game", () => {
    expect(parseMemory('{"games":{"you":2,"her":1,"draw":0}}')).toMatchObject({ letters: { you: 2, her: 1, draw: 0 }, dots: { you: 0, her: 0, draw: 0 } });
  });

  test("ten visits show ten different scenes, and after that the one seen longest ago", () => {
    let seen: string[] = [];
    const ids = scenes.map((s) => s.id);
    const shown = Array.from({ length: 12 }, () => {
      const id = nextInOrder(ids, seen)!;
      seen = [...seen.filter((s) => s !== id), id];
      return id;
    });
    expect(ids.length).toBe(10);
    expect(shown.slice(0, 10)).toEqual(ids);
    expect(shown.slice(10)).toEqual(ids.slice(0, 2));
  });

  test("no small moment comes back before all were seen", () => {
    let seen: string[] = [];
    const ids = moments.map((m) => m.id);
    const random = randomFrom(5);
    for (let i = 0; i < ids.length; i++) {
      const id = nextByChance(ids, seen, random)!;
      expect(seen).not.toContain(id);
      seen = [...seen, id];
    }
    expect(nextByChance(ids, seen, random)).toBeDefined();
    expect(nextByChance([], seen, random)).toBeUndefined();
  });
});

describe("what she notices", () => {
  const shape = (id: string, props: object = {}, at: object = {}) => ({ id, typeName: "shape", type: "annotation", x: 0, y: 0, rot: 0, z: 1, props, ...at }) as unknown as AnyShape;
  const canvas = (...shapes: AnyShape[]) => new Map(shapes.map((s) => [s.id as string, s]));
  const a = shape("a", { text: "one" });
  const b = shape("b");
  const cases: Array<[string, Map<string, AnyShape>, unknown]> = [
    ["nothing", canvas(a, b), null],
    ["moved", canvas(shape("a", { text: "one" }, { x: 50 }), b), { trigger: "moved" }],
    ["a tiny move is nothing", canvas(shape("a", { text: "one" }, { x: 2 }), b), null],
    ["edited", canvas(shape("a", { text: "two" }), b), { trigger: "edited" }],
    ["deleted", canvas(a), { trigger: "deleted" }],
    ["drew", canvas(a, b, shape("c", {}, { type: "draw" })), { trigger: "drew" }],
    ["wrote", canvas(a, b, shape("c", {}, { type: "text" })), { trigger: "wrote" }],
    ["undid a deletion", canvas(a, b, shape("c")), { trigger: "undid" }],
    ["resized", canvas(shape("a", { text: "one", w: 90 }), b), { trigger: "resized" }],
    ["reset", canvas(shape("x"), shape("y")), "reset"],
    ["everything deleted", canvas(), "cleared"],
  ];
  test.each(cases)("%s", (_name, after, expected) => {
    const seen = compare(canvas(a, b), after);
    if (expected && typeof expected === "object") expect(seen).toMatchObject(expected);
    else expect(seen).toEqual(expected as never);
  });

  test("she has an answer for everything the visitor can do to her work", () => {
    expect(whatChanged(a, undefined)).toBe("erased");
    expect(whatChanged(a, a)).toBe("only held");
    expect(whatChanged(a, shape("a", { text: "two" }))).toBe("rewrote");
    expect(whatChanged(a, shape("a", { text: "one", h: 9 }))).toBe("resized");
    expect(whatChanged(a, shape("a", { text: "one" }, { x: 40 }))).toBe("moved");
    for (const did of ["erased", "erased again", "only held", "rewrote", "resized", "moved"] as const) expect(answersTo(did).length).toBeGreaterThan(0);
    for (const did of DID) expect(ANSWERS[did].hers !== "-" || ANSWERS[did].other !== "-").toBe(true);
    expect(readFileSync("docs/prerita-cursor.md", "utf8")).toContain("```mermaid\n" + answersChart() + "\n```");
  });

  test("a recording keeps only what changed", () => {
    expect(difference(a, a)).toBeNull();
    expect(difference(a, undefined)).toEqual({ hidden: true });
    expect(difference(a, shape("a", { text: "two" }, { x: 4 }))).toEqual({ dx: 4, props: { text: "two" } });
  });
});

describe("acts", () => {
  const all = [...scenes, ...moments, offerGame, ...reactions, ...answers];
  test("there are enough of them, each with its own id", () => {
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
    expect(moments.filter((m) => m.kind === "moment").length).toBeGreaterThanOrEqual(20);
    const triggers = Map.groupBy(reactions, (r) => r.trigger);
    for (const [, three] of triggers) expect(three.length).toBe(3);
  });

  test("ids work as file names of recordings", () => {
    for (const { id } of all) expect(id).toMatch(/^(scene|moment|reaction|rare)-[a-z0-9-]+$/);
  });

  test("she only comes to the public canvas pages", () => {
    expect(["/", "/work", "/work/fitpass-partner-app", "/about", "/contact"].map(pageKind)).toEqual(["home", "work", "case", "about", "contact"]);
    expect(["/404", "/meta/typography", "/blog/x", "/work/unknown", "/work/x/y", "/nope"].map(pageKind)).toEqual([null, null, null, null, null, null]);
  });

  test("no dashes in what she says", () => {
    const texts = (value: unknown): string[] =>
      typeof value === "string" ? [value] : typeof value === "function" ? [String(value(2000, 1, null))] : value && typeof value === "object" ? Object.values(value).flatMap(texts) : [];
    for (const text of texts({ ...content })) expect(text).not.toMatch(/—|–| -- /);
  });
});
