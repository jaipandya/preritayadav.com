/**
 * Moves her cursor like a person does. Acts (./scenes.ts, ./moments.ts, ./reactions.ts) are written with these steps.
 *
 * Every step waits for animation frames, never for timers. So all of it stands still in a hidden tab or behind the
 * build window, and all of it can be cut short at any frame: the step throws `Stopped`, and the show cleans up.
 */
import type { AnyShape, Editor, ShapeId, ShapePreview, Vec } from "@/lib/canvas";
import { keyboard, otherHand } from "@/lib/foley";
import { colors } from "@/lib/colors";
import { Machine, type Event } from "./machine";
import { BACKSPACE, planMove, planStroke, planTyping, type Random, type Sample } from "./motion";
import { isSmall, Stage, type Choice } from "./stage";
import type { Mark, Take } from "./types";

export type StopReason = "takeover" | "reset" | "forbid" | "gone";
export class Stopped extends Error {
  constructor(readonly reason: StopReason) {
    super(reason);
  }
}
/** What the act needs is not on the canvas, or the visitor deleted it. */
export class Missing extends Error {}

export type Watched = { samples: Sample[]; href: string | null; ms: number };

export class Director {
  readonly stage: Stage;
  /** Where the visitor's pointer is, in page coordinates, if it is on the canvas. */
  visitor: Vec | null = null;
  /** Where the visitor did the thing she is reacting to. */
  spot: Vec = { x: 0, y: 0 };
  /** What the visitor took away: what she can bring back. */
  lost: AnyShape[] = [];
  /** Every shape this act is about, as it was. */
  readonly touched = new Map<ShapeId, AnyShape>();
  /** The visitor uses a finger: there is no pointer between taps. */
  touch = false;
  /** 1 is real time. The rehearsal panel can go faster. */
  speed = 1;
  /** Called between two steps, where someone would look up from their work. */
  between: (() => Promise<void>) | null = null;
  /** The visitor is typing or dragging. */
  busy = () => false;

  private stop: StopReason | null = null;
  private answer: ((id: string) => void) | null = null;
  private watching: Watched | null = null;
  private watchingFrom = 0;
  private linksAnswer = false;
  /** Called after a change that is really made to the canvas, but not by the visitor's hand. */
  onCommit = () => {};
  private clock = 0;
  private history: Array<[string, ShapePreview | null]> = [];

  constructor(
    readonly editor: Editor,
    readonly machine: Machine,
    readonly random: Random,
    readonly path: string,
    private readonly paused: () => boolean
  ) {
    this.stage = new Stage(editor);
  }

  // ─── Time ──────────────────────────────────────────────────

  /** Cut the current step short. "gone" is for good: the page is closing. */
  interrupt(reason: StopReason) {
    if (this.stop !== "gone") this.stop = reason;
    this.answer = null;
    this.watching = null;
  }

  /** The show dealt with the interruption. */
  carryOn() {
    if (this.stop !== "gone") this.stop = null;
  }

  get isGone() {
    return this.stop === "gone";
  }

  private check() {
    if (this.stop) throw new Stopped(this.stop);
  }

  /** Until the next frame. Returns the milliseconds that passed, and does not count time spent paused. */
  async frame(): Promise<number> {
    this.check();
    let last = performance.now();
    for (;;) {
      const now = await new Promise<number>((done) => requestAnimationFrame(done));
      this.check();
      if (!this.paused()) {
        // A long gap means the tab was hidden.
        const passed = Math.min(Math.max(now - last, 0), 100) * this.speed;
        this.clock += passed;
        return passed;
      }
      last = now;
    }
  }

  async wait(ms: number) {
    for (let left = ms; left > 0; ) left -= await this.frame();
  }

  /** Between `low` and `high` milliseconds. */
  pause(low: number, high = low * 1.6) {
    return this.wait(low + this.random() * (high - low));
  }

  private must(event: Event) {
    if (!this.machine.send(event)) throw new Error(`Cannot ${event} while ${this.machine.state}`);
  }

  // ─── Things on the canvas ──────────────────────────────────

  private resolve(name: string) {
    return name.startsWith("case:") ? `${this.path.split("/").pop()}-${name.slice(5)}` : name;
  }

  shape(name: string): AnyShape {
    const shape = this.stage.find(this.resolve(name));
    if (!shape) throw new Missing(this.resolve(name));
    this.touched.set(shape.id, shape);
    return shape;
  }

  box(name: string) {
    const box = this.stage.boxOf(this.resolve(name));
    if (!box) throw new Missing(this.resolve(name));
    this.shape(name);
    return box;
  }

  has(name: string) {
    return this.stage.boxOf(this.resolve(name)) !== null;
  }

  /** Whether the top left part of the shape is on screen: where she would work on it. */
  sees(name: string) {
    const box = this.stage.boxOf(this.resolve(name));
    return !!box && this.stage.inView({ x: box.x + Math.min(box.w / 2, 90), y: box.y + Math.min(box.h / 2, 60) });
  }

  // ─── Moving ────────────────────────────────────────────────

  private put(point: Vec) {
    this.stage.cursor = point;
  }

  private async glide(to: Vec, onStep?: (at: Vec) => void) {
    const move = planMove(this.stage.cursor, to, this.random);
    for (let t = 0; t < move.ms; ) {
      t += await this.frame();
      this.put(move.at(t));
      onStep?.(this.stage.cursor);
    }
  }

  async moveTo(to: Vec) {
    await this.lookUp();
    await this.glide(to);
  }

  /** To a place on a shape: `fx` and `fy` from 0 to 1, a little different every time. */
  async to(name: string, { fx = 0.5, fy = 0.5, dx = 0, dy = 0 } = {}) {
    const near = (n: number) => n + (this.random() - 0.5) * 6;
    const { x, y, w, h } = this.box(name);
    await this.moveTo({ x: near(x + w * fx) + dx, y: near(y + h * fy) + dy });
  }

  private async lookUp() {
    // Not in the way of someone who is typing or dragging.
    while (this.busy()) await this.frame();
    await this.between?.();
  }

  async click() {
    this.stage.set({ pressed: true });
    await this.pause(55, 100);
    this.stage.set({ pressed: false });
  }

  /** Hardly moving, the way a hand rests on a mouse while someone thinks. */
  async think(ms: number) {
    for (let left = ms * (0.8 + this.random() * 0.4); left > 0; ) {
      const rest = Math.min(left, 500 + this.random() * 1400);
      await this.wait(rest);
      left -= rest;
      await this.lookUp();
      if (left > 0 && this.random() < 0.45) {
        const { x, y } = this.stage.cursor;
        await this.glide({ x: x + (this.random() - 0.5) * 22, y: y + (this.random() - 0.5) * 16 });
      }
    }
  }

  async enter() {
    const { width, height } = this.editor.getViewportScreenBounds();
    const camera = this.editor.getCamera();
    const page = (x: number, y: number) => ({ x: x / camera.z - camera.x, y: y / camera.z - camera.y });
    this.put(page(width + 40, height * (0.25 + this.random() * 0.5)));
    this.stage.set({ visible: true });
    await this.glide(page(width * (0.72 + this.random() * 0.12), height * (0.3 + this.random() * 0.3)));
  }

  async exit() {
    this.stage.set({ bubble: "", choices: [] });
    const { width } = this.editor.getViewportScreenBounds();
    const camera = this.editor.getCamera();
    await this.glide({ x: (width + 60) / camera.z - camera.x, y: this.stage.cursor.y + (this.random() - 0.5) * 160 });
    this.stage.set({ visible: false });
  }

  // ─── Changing shapes, as far as anyone can see ─────────────

  private show(name: string, patch: ShapePreview | null) {
    const shape = this.shape(name);
    this.stage.patch(shape.id, patch);
  }

  private patchOf(name: string): ShapePreview {
    return this.editor.getPreview(this.shape(name).id) ?? {};
  }

  /** Remember how the shape shows now, for `undo`. */
  private keep(name: string) {
    this.history.push([name, this.editor.getPreview(this.shape(name).id)]);
  }

  /** Take hold of a shape and put it down somewhere else. */
  async drag(name: string, dx: number, dy: number, at: { fx?: number; fy?: number } = {}) {
    await this.to(name, { fx: 0.3, fy: 0.4, ...at });
    await this.pause(80, 200);
    this.keep(name);
    const from = this.patchOf(name);
    const start = { ...this.stage.cursor };
    this.stage.set({ pressed: true });
    await this.glide({ x: start.x + dx, y: start.y + dy }, (p) =>
      this.show(name, { ...from, dx: (from.dx ?? 0) + p.x - start.x, dy: (from.dy ?? 0) + p.y - start.y })
    );
    this.show(name, { ...from, dx: (from.dx ?? 0) + dx, dy: (from.dy ?? 0) + dy });
    await this.pause(60, 140);
    this.stage.set({ pressed: false });
  }

  /** The smallest step anyone can see: one pixel, or a few where the canvas is zoomed out. */
  get pixel() {
    return isSmall(this.editor) ? 3 : 1;
  }

  /** One press of an arrow key. */
  nudge(name: string, dx: number, dy = 0) {
    this.keep(name);
    const from = this.patchOf(name);
    this.show(name, { ...from, dx: (from.dx ?? 0) + dx, dy: (from.dy ?? 0) + dy });
  }

  change(name: string, patch: ShapePreview) {
    this.keep(name);
    const from = this.patchOf(name);
    this.show(name, { ...from, ...patch, props: { ...from.props, ...patch.props } });
  }

  textOf(name: string, prop = "text"): string {
    return String(this.editor.present(this.shape(name)).props[prop] ?? "");
  }

  /** Double click into a text. */
  async openText(name: string, prop = "text", all = false) {
    const value = this.textOf(name, prop);
    const end = Math.min(0.8, (value.split("\n").pop()!.length * 7) / this.box(name).w);
    await this.to(name, { fx: Math.max(0.12, end), fy: 0.6 });
    await this.click();
    await this.pause(60, 110);
    await this.click();
    this.stage.set({ focus: { id: this.shape(name).id, value, all } });
    await this.pause(250, 600);
  }

  closeText() {
    this.stage.set({ focus: null });
  }

  /** Change the text being edited into `text`: back to where they differ, then type the rest. */
  async type(name: string, text: string, prop = "text") {
    this.keep(name);
    let shown = this.textOf(name, prop);
    const put = (next: string) => {
      shown = next;
      const from = this.patchOf(name);
      this.show(name, { ...from, props: { ...from.props, [prop]: next } });
      this.stage.set({ focus: { id: this.shape(name).id, value: next, all: false } });
    };
    if (this.stage.focus?.all) {
      put("");
      await this.pause(200, 500);
    }
    let same = 0;
    while (same < shown.length && shown[same] === text[same]) same++;
    const back = shown.length - same;
    for (let i = 0; i < back; i++) {
      // A held key: slow for the first letter, then quick.
      await this.wait(i === 0 ? 90 : i === 1 ? 260 : 32);
      keyboard.tap(BACKSPACE);
      put(shown.slice(0, -1));
    }
    if (back) await this.pause(180, 700);
    for (const { wait, key } of planTyping(text.slice(same), this.random)) {
      await this.wait(wait);
      keyboard.tap(key);
      put(key === BACKSPACE ? shown.slice(0, -1) : shown + key);
      // Between two words she can be interrupted.
      if (key === " ") await this.lookUp();
    }
  }

  /** Step back through what she changed, one press at a time. */
  async undo(steps = this.history.length) {
    this.closeText();
    for (let i = 0; i < steps && this.history.length; i++) {
      const [name, patch] = this.history.pop()!;
      this.show(name, patch);
      await this.pause(130, 240);
    }
  }

  // ─── Drawing ───────────────────────────────────────────────

  /** Draw lines, in page coordinates. */
  async draw(lines: Vec[][], { color = colors.ink as string, width = 1.8, pace = 0.42, dashed = false } = {}): Promise<Mark[]> {
    const drawn: Mark[] = [];
    this.stage.set({ tool: "pencil" });
    for (const line of lines) {
      const points = planStroke(line, this.random);
      if (!points.length) continue;
      await this.moveTo(points[0]);
      await this.pause(50, 130);
      const mark = this.stage.addMark({ points: [points[0]], color, width, dashed });
      otherHand.down("chalk", this.onScreen());
      this.stage.set({ pressed: true });
      let done = 1;
      let reach = 0;
      try {
        while (done < points.length) {
          // Slower at the start and end of a line.
          const part = done / points.length;
          reach += (await this.frame()) * pace * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(0.92, part + 0.08)));
          while (done < points.length) {
            const step = Math.hypot(points[done].x - points[done - 1].x, points[done].y - points[done - 1].y);
            if (step > reach) break;
            reach -= step;
            this.stage.extend(mark, points[done]);
            done++;
          }
          this.put(points[done - 1]);
          otherHand.move(this.onScreen());
        }
      } finally {
        otherHand.up();
        this.stage.set({ pressed: false });
      }
      drawn.push(mark);
    }
    this.stage.set({ tool: "arrow" });
    return drawn;
  }

  /** Rows of dots, put down in passing. */
  async dots(rows: Vec[][], width: number) {
    this.stage.set({ tool: "pencil" });
    for (const row of rows) {
      await this.moveTo(row[0]);
      const left = [...row];
      const put = () => this.stage.addMark({ points: [left.shift()!], color: colors.ink, width });
      put();
      const last = row[row.length - 1];
      await this.glide(last, (at) => {
        while (left.length > 1 && at.x >= left[0].x) put();
      });
      while (left.length) put();
    }
    this.stage.set({ tool: "arrow" });
  }

  private onScreen() {
    const { x, y } = this.stage.toScreen(this.stage.cursor);
    const view = this.editor.getViewportScreenBounds();
    return { x: x + view.x, y: y + view.y };
  }

  async erase(marks: Mark[]) {
    this.stage.set({ tool: "eraser" });
    for (const mark of [...marks].reverse()) {
      const points = this.stage.marks.find((m) => m.id === mark.id)?.points;
      if (!points) continue;
      await this.moveTo(points[points.length - 1]);
      otherHand.down("eraser", this.onScreen());
      this.stage.set({ pressed: true });
      try {
        await this.glide(points[Math.floor(points.length / 2)], () => otherHand.move(this.onScreen()));
      } finally {
        otherHand.up();
      }
      this.stage.removeMark(mark.id);
      this.stage.set({ pressed: false });
    }
    this.stage.set({ tool: "arrow" });
  }

  /** Rub out a whole shape, as far as anyone can see. */
  async scrub(name: string) {
    const { x, y } = this.stage.cursor;
    otherHand.down("eraser", this.onScreen());
    this.stage.set({ pressed: true });
    try {
      for (const [dx, dy] of [[34, -8], [4, 10], [44, 4]]) await this.glide({ x: x + dx, y: y + dy }, () => otherHand.move(this.onScreen()));
    } finally {
      otherHand.up();
      this.stage.set({ pressed: false });
    }
    this.change(name, { hidden: true });
  }

  // ─── Talking ───────────────────────────────────────────────

  /** Typed into the bubble as she thinks of it, then left there long enough to read. */
  async say(text: string, hold = 700 + text.length * 48) {
    await this.lookUp();
    let shown = "";
    for (const { wait, key } of planTyping(text, this.random, 0.012)) {
      await this.wait(wait * 0.62);
      shown = key === BACKSPACE ? shown.slice(0, -1) : shown + key;
      this.stage.set({ bubble: shown });
    }
    await this.wait(hold);
  }

  hush() {
    this.stage.set({ bubble: "", choices: [] });
  }

  /** Ask something with buttons to answer. Null when there is no answer in time. */
  async ask(text: string, choices: Choice[], ms = 20_000): Promise<string | null> {
    await this.say(text, 100);
    this.must("ask");
    let given: string | null = null;
    this.answer = (id) => (given = id);
    this.stage.set({ choices });
    for (let left = ms; left > 0 && given === null; ) left -= await this.frame();
    this.answer = null;
    this.stage.set({ choices: [], bubble: "" });
    this.must("answered");
    return given;
  }

  /** The visitor pressed one of the buttons. */
  choose(id: string) {
    this.answer?.(id);
  }

  // ─── Watching the visitor ──────────────────────────────────

  /**
   * Follow what the visitor does until `done` says it is enough, or time is up. With `links`, a pressed link ends it
   * too and does not open.
   */
  async watch(ms: number, { done, links = false }: { done?: () => boolean; links?: boolean } = {}): Promise<Watched> {
    this.must("watch");
    const from = this.clock;
    const seen: Watched = { samples: [], href: null, ms: 0 };
    this.watching = seen;
    this.linksAnswer = links;
    this.watchingFrom = from;
    while (seen.href === null && this.clock - from < ms && !done?.()) {
      await this.frame();
      if (this.visitor && !this.touch) seen.samples.push({ ...this.visitor, at: this.clock - from });
    }
    seen.ms = this.clock - from;
    this.watching = null;
    this.must("watched");
    return seen;
  }

  /** A finger touched the canvas. While she is watching, taps are all there is to see. */
  tap(point: Vec) {
    this.watching?.samples.push({ ...point, at: this.clock - this.watchingFrom });
  }

  /** A link was pressed. In a user test that is the answer, and the page stays. */
  takeLink(href: string): boolean {
    if (!this.watching || !this.linksAnswer || this.watching.href !== null) return false;
    this.watching.href = href;
    return true;
  }

  // ─── Recordings ────────────────────────────────────────────

  /** Play a recording by Prerita, placed from its anchor. */
  async play(take: Take) {
    const origin = this.originOf(take.anchor);
    const marks = new Map<number, Mark>();
    const notes = new Map<number, number>();
    const first = take.steps.find((s) => s[1] === "m");
    if (first) await this.moveTo({ x: origin.x + (first[2] as number), y: origin.y + (first[3] as number) });
    let now = 0;
    for (const step of take.steps) {
      while (now < step[0]) now += await this.frame();
      switch (step[1]) {
        case "m":
          this.put({ x: origin.x + step[2], y: origin.y + step[3] });
          break;
        case "d":
        case "u":
          this.stage.set({ pressed: step[1] === "d" });
          break;
        case "p": {
          // A shape the visitor deleted is not there to change.
          if (!this.has(step[2])) break;
          const text = step[3]?.props?.text ?? step[3]?.props?.label;
          if (typeof text === "string" && text !== this.textOf(step[2], step[3]?.props?.text ? "text" : "label")) keyboard.tap(text.slice(-1));
          this.show(step[2], step[3]);
          break;
        }
        case "s": {
          const point = { x: origin.x + step[3], y: origin.y + step[4] };
          const mark = marks.get(step[2]);
          if (mark) this.stage.extend(mark, point);
          else marks.set(step[2], this.stage.addMark({ points: [point], color: colors.ink, width: 1.8 }));
          break;
        }
        case "e": {
          const mark = marks.get(step[2]);
          if (mark) this.stage.removeMark(mark.id);
          break;
        }
        case "b":
          this.stage.set({ bubble: step[2] });
          break;
        case "n":
          notes.set(step[2], this.stage.putNote({ id: notes.get(step[2]), x: origin.x + step[3], y: origin.y + step[4], text: step[5], sticky: false }).id);
          break;
      }
    }
    await this.wait(600);
  }

  originOf(anchor: string): Vec {
    return anchor === "visitor" ? this.spot : this.box(anchor);
  }

  /** Every shape is as the visitor left it, and nothing of hers is left. */
  tidy() {
    this.history = [];
    this.stage.clear();
  }

  idOf(name: string): ShapeId {
    return this.shape(name).id;
  }
}
