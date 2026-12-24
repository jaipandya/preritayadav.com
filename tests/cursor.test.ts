/** Prerita's cursor (lib/cursor): the state chart, how she moves and types, what she remembers, what she notices. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { EVENTS, Machine, STATES, TABLE, chart, type Event, type State } from "../lib/cursor/machine";
import { BACKSPACE, circle, longestPause, planMove, planStroke, planTyping, randomFrom } from "../lib/cursor/motion";
import { placeTag } from "../lib/cursor/place";
import { nextByChance, nextInOrder, parseMemory } from "../lib/cursor/memory";
import { compare } from "../lib/cursor/observer";
import { difference } from "../lib/cursor/recorder";
import { scenes } from "../lib/cursor/scenes";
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
        const { left, top } = placeTag({ x, y }, tag, { w, h }, true);
        expect(x + left).toBeGreaterThanOrEqual(6);
        expect(x + left + tag.w).toBeLessThanOrEqual(w);
        expect(y + top).toBeGreaterThanOrEqual(6);
        expect(y + top + tag.h).toBeLessThanOrEqual(h - 52);
      }
    }
  }
});

describe("memory", () => {
  test("anything unreadable is a first visit", () => {
    for (const raw of [null, "", "{", "null", "3", "[]", '{"visits":"x","seen":4,"test":1}']) expect(parseMemory(raw)).toMatchObject({ visits: 0, seen: [] });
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
    ["reset", canvas(shape("x"), shape("y")), "reset"],
    ["everything deleted", canvas(), "reset"],
  ];
  test.each(cases)("%s", (_name, after, expected) => {
    const seen = compare(canvas(a, b), after);
    if (expected && typeof expected === "object") expect(seen).toMatchObject(expected);
    else expect(seen).toEqual(expected as never);
  });

  test("a recording keeps only what changed", () => {
    expect(difference(a, a)).toBeNull();
    expect(difference(a, undefined)).toEqual({ hidden: true });
    expect(difference(a, shape("a", { text: "two" }, { x: 4 }))).toEqual({ dx: 4, props: { text: "two" } });
  });
});

describe("acts", () => {
  const all = [...scenes, ...moments, ...reactions];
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
      typeof value === "string" ? [value] : typeof value === "function" ? [String(value(2000))] : value && typeof value === "object" ? Object.values(value).flatMap(texts) : [];
    for (const text of texts({ ...content })) expect(text).not.toMatch(/—|–| -- /);
  });
});
