/**
 * Runs her visit to one page: when she comes, what she does next, and how she answers the visitor. One for each canvas
 * that is open, made by components/cursor/CursorLayer.tsx.
 *
 * What she may do when is in ./machine.ts. All other conditions (hidden tab, build window, visitor busy, less motion)
 * are handled here, in one place each.
 */
import type { AnyShape, CanvasPointerEvent, Editor, ShapeId } from "@/lib/canvas";
import { answerActs, answers, answersTo, whatChanged } from "./answers";
import { Director, Missing, Stopped } from "./director";
import { offerGame, startGame, type Game } from "./game";
import { setLinkTaker } from "./links";
import { Machine, type State } from "./machine";
import { arriveAt, isHidden, nextByChance, nextInOrder, readMemory, remember, see, setHidden } from "./memory";
import { moments } from "./moments";
import { randomFrom } from "./motion";
import { observe, type Seen } from "./observer";
import { reactions } from "./reactions";
import { scenes } from "./scenes";
import { isSmall } from "./stage";
import { loadTake } from "./takes";
import { pageKind, type Act, type PageKind, type Trigger } from "./types";

export const allActs: Act[] = [...scenes, ...moments, offerGame, ...reactions, ...answers];

/** Things she does on a page before she leaves for a while. */
const PER_STAY = 4;
/** Less on a phone, where she covers more of what the visitor reads. */
const PER_STAY_SMALL = 3;
const RARE = 1 / 20;
/** A scene that was watched for this long is not shown again next time. */
const SEEN_AFTER_MS = 8_000;
const REACTION_REST_MS = 22_000;
const IDLE_MS = 45_000;
const AWAY_LONG_ENOUGH_MS = 15_000;
const HIGH_FIVE_MS = 700;
/** Erasing this many things in this time looks like a plan. */
const SPREE = 3;
const SPREE_MS = 60_000;

export class Show {
  readonly director: Director;
  readonly machine: Machine;
  readonly kind: PageKind | null;
  /** What she is doing, for the menu and the rehearsal panel. */
  current: Act | null = null;
  /** The current act is a recording by Prerita herself. */
  recorded = false;
  /** The rehearsal panel is in charge: nothing happens by itself. */
  manual = false;
  /** The panel is recording: she keeps out of the way. */
  suspended = false;

  private readonly cleanups: Array<() => void> = [];
  private readonly random = randomFrom((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0);
  private readonly stay: AbortController = new AbortController();
  private waiting: { trigger: Trigger; at: { x: number; y: number } } | null = null;
  /** The visitor did something to what she was working on. */
  private taken: AnyShape | null = null;
  /** What she brought back once, by `variationId`. She does not do that twice. */
  private readonly broughtBack = new Set<unknown>();
  private erasedAt: number[] = [];
  private lastReaction = -Infinity;
  private lastAction = performance.now();
  private idleSaid = false;
  private hiddenAt = 0;
  private touching = 0;
  private pressed = false;
  private asked: Act | null = null;
  private lessMotion = false;
  private broken = false;
  private readonly skipOwn: () => void;
  /** Ends the waiting while she is not allowed. */
  private wake: (() => void) | null = null;

  constructor(readonly editor: Editor, path: string) {
    this.kind = pageKind(path);
    this.machine = new Machine(() => this.director.stage.set());
    this.director = new Director(editor, this.machine, this.random, path, () => this.isPaused());
    this.director.between = () => this.answerVisitor();
    this.director.busy = () => this.visitorBusy();

    const observer = observe(editor, () => this.visitorBusy(), (seen, gone) => this.onChange(seen, gone));
    this.skipOwn = observer.skip;
    this.director.onCommit = observer.skip;
    this.cleanups.push(observer.stop);
    this.listen();
    setLinkTaker((href) => this.director.takeLink(href));
    this.cleanups.push(() => setLinkTaker(null));

    if (this.kind) arriveAt(Date.now());
    this.updateAllowed();
    void this.run();
  }

  dispose() {
    this.stay.abort();
    this.wake?.();
    this.director.interrupt("gone");
    this.cleanups.forEach((fn) => fn());
    this.director.stage.following = false;
    this.director.tidy();
  }

  // ─── Whether she may be here ───────────────────────────────

  private updateAllowed = () => {
    const allowed = this.offered && !isHidden();
    if (allowed && this.machine.send("allow")) this.wake?.();
    else if (allowed) return;
    else this.cutShort("forbid");
  };

  /** The page has a place for her: the visitor can send her away or invite her back. */
  get offered() {
    return this.kind !== null && !this.lessMotion && !this.broken;
  }

  hide() {
    setHidden(true);
    this.updateAllowed();
  }

  invite() {
    setHidden(false);
    this.updateAllowed();
  }

  /** A click or tap on her: go to where she is, or a high five. */
  touchHer() {
    const { stage } = this.director;
    this.acted();
    if (!stage.inView(stage.cursor, -30)) this.follow(true);
    else if (performance.now() - this.lastReaction > 6_000) this.notice("highfive", stage.cursor);
  }

  /** The visitor wants to play, whatever she is doing, and also when they sent her away. */
  startGame(game: Game) {
    this.asked = startGame[game];
    if (this.machine.state === "off") this.invite();
    // Between two things she sees it by herself.
    else if (this.current || this.machine.state === "reacting") this.cutShort("takeover");
  }

  stopGame() {
    if (!this.director.stage.board) return;
    this.taken = null;
    this.cutShort("takeover");
  }

  follow(on: boolean) {
    this.director.stage.set({ following: on });
  }

  // ─── The visitor ───────────────────────────────────────────

  private isPaused() {
    return this.suspended || document.hidden || document.body.classList.contains("is-building");
  }

  private visitorBusy() {
    if (this.editor.getEditingShapeId()) return true;
    const tool = this.editor.getCurrentToolId();
    return this.pressed && tool !== "browse" && tool !== "hand";
  }

  private acted() {
    this.lastAction = performance.now();
    this.idleSaid = false;
  }

  private listen() {
    const { editor, director } = this;
    const on = <K extends keyof WindowEventMap>(name: K, fn: (e: WindowEventMap[K]) => void, target: EventTarget = window, capture = false) => {
      target.addEventListener(name, fn as EventListener, { capture, passive: !capture });
      this.cleanups.push(() => target.removeEventListener(name, fn as EventListener, { capture }));
    };

    this.cleanups.push(
      editor.on("event", (e: CanvasPointerEvent) => {
        this.acted();
        director.visitor = editor.screenToPage(e.point);
        if (e.name === "pointer_down") {
          this.pressed = true;
          director.stage.following = false;
        }
        if (e.name === "pointer_up") this.pressed = false;
      }),
      editor.on("grab", (id: ShapeId) => {
        this.taken = editor.getShape(id) ?? null;
        this.cutShort("takeover");
      })
    );
    on("pointerdown", (e) => {
      director.touch = e.pointerType !== "mouse";
      if (director.touch && editor.getContainer().contains(e.target as Node)) director.tap(editor.screenToPage({ x: e.clientX, y: e.clientY }));
    }, window, true);
    // Let go outside the canvas.
    on("pointerup", () => (this.pressed = false));
    on("pointercancel", () => (this.pressed = false));
    // A finger that is lifted is not pointing at anything.
    on("pointerup", (e) => {
      if (e.pointerType !== "mouse") director.visitor = null;
    });
    on("blur", () => (this.pressed = false));
    on("keydown", () => this.acted());
    on("wheel", () => {
      this.acted();
      if (director.stage.following) this.follow(false);
    });
    on("pointerleave", () => (director.visitor = null), editor.getContainer());
    // Links outside the canvas (the menu, the footer) count in a user test too.
    on(
      "click",
      (e) => {
        const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
        if (!link || link.closest("[data-cursor-ui]") || !director.takeLink(link.getAttribute("href")!)) return;
        e.preventDefault();
        e.stopPropagation();
      },
      window,
      true
    );

    const onVisibility = () => {
      if (document.hidden) this.hiddenAt = performance.now();
      else {
        const wasAway = this.hiddenAt > 0 && performance.now() - this.hiddenAt > AWAY_LONG_ENOUGH_MS;
        this.acted();
        if (wasAway) this.notice("returned", director.stage.cursor);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    this.cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.lessMotion = motion.matches;
    const onMotion = () => {
      this.lessMotion = motion.matches;
      this.updateAllowed();
    };
    motion.addEventListener("change", onMotion);
    this.cleanups.push(() => motion.removeEventListener("change", onMotion));
    // Another tab sent her away.
    on("storage", () => this.updateAllowed());
  }

  /** The visitor finished changing the page. Everything that can be is in the table in ./answers.ts. */
  private onChange(seen: Exclude<Seen, null>, gone: AnyShape[]) {
    const { director, machine } = this;
    if (seen === "reset" || seen === "cleared") {
      this.erasedAt = [];
      this.taken = null;
      if (seen === "reset") {
        this.broughtBack.clear();
        remember(() => ({ movedVisit: undefined }));
      } else director.lost = gone.filter((s) => this.editor.isCustomShape(s));
      this.next(seen === "reset" ? answerActs.freshStart : answerActs.blank);
      return this.cutShort("reset");
    }
    if (seen.trigger === "moved") remember((m) => ({ movedVisit: m.visits }));
    // Being dealt with in `answerTaken`.
    if (this.taken) return;
    if (seen.trigger === "deleted") {
      const shape = gone.find((s) => s.id === seen.id);
      // Without a press on the shape itself: with the keyboard, or the eraser came from somewhere else.
      const hers = !!this.current && machine.state !== "watching" && director.touched.has(seen.id as ShapeId);
      if (shape && (hers || this.broughtBack.has(shape.meta?.variationId))) {
        this.taken = shape;
        if (this.current) return this.cutShort("takeover");
        director.lost = [shape];
        this.taken = null;
        return this.next(answerActs.giveIn);
      }
      const now = performance.now();
      this.erasedAt = [...this.erasedAt.filter((at) => now - at < SPREE_MS), now];
      if (this.erasedAt.length >= SPREE) {
        this.erasedAt = [];
        director.lost = shape ? [shape] : [];
        return this.next(answerActs.rampage);
      }
    }
    this.notice(seen.trigger, seen.at);
  }

  /** Something she does as soon as she can, if she is here to see it. */
  private next(act: Act) {
    if (!this.manual && this.director.stage.visible) this.asked = act;
  }

  /** She was interrupted by the visitor taking her work. Once they are done with it she sees what they did. */
  private async answerTaken() {
    const { taken, director } = this;
    if (!taken) return;
    try {
      for (let ms = 0; ms < 20_000 && this.visitorBusy(); ) ms += await director.frame();
      await this.rest(500);
    } finally {
      this.taken = null;
    }
    if (this.asked) return;
    const name = taken.meta?.variationId;
    let did = whatChanged(taken, this.editor.getShape(taken.id));
    if (did === "erased" && this.broughtBack.has(name)) did = "erased again";
    const options = answersTo(did);
    const id = nextByChance(options.map((a) => a.id), readMemory().seen, this.random);
    const answer = options.find((a) => a.id === id);
    if (!answer) return;
    director.lost = [taken];
    if (answer === answerActs.bringBack) this.broughtBack.add(name);
    await this.act(answer);
  }

  /** The visitor did something she could answer. She does not always, and never twice in a row. */
  private notice(trigger: Trigger, at: { x: number; y: number }) {
    const { stage } = this.director;
    // She is waiting for an answer or watching: what the visitor does is that answer.
    if (this.machine.state === "asking" || this.machine.state === "watching") return;
    if (this.manual || !stage.visible || !stage.inView(at, -40)) return;
    const sure = trigger === "highfive" || this.lastReaction === -Infinity;
    if (!sure && (performance.now() - this.lastReaction < REACTION_REST_MS || this.random() < 0.3)) return;
    this.waiting = { trigger, at: { ...at } };
  }

  /** Two cursors held together, or nobody moving for a while. Looked at between her steps. */
  private watchVisitor(passed: number) {
    const { visitor, stage } = this.director;
    const now = performance.now();
    const near = visitor && !this.pressed && Math.hypot(visitor.x - stage.cursor.x, visitor.y - stage.cursor.y) * this.editor.getZoomLevel() < 26;
    this.touching = near ? this.touching + passed : 0;
    if (this.touching > HIGH_FIVE_MS && now - this.lastReaction > 6_000) {
      this.touching = 0;
      this.notice("highfive", stage.cursor);
    }
    if (!this.idleSaid && now - this.lastAction > IDLE_MS) {
      this.idleSaid = true;
      this.notice("idle", visitor ?? stage.cursor);
    }
  }

  /** Runs between two steps of whatever she is doing. */
  private async answerVisitor() {
    const waiting = this.waiting;
    if (!waiting) return;
    this.waiting = null;
    const ids = reactions.filter((r) => r.trigger === waiting.trigger).map((r) => r.id);
    const act = reactions.find((r) => r.id === nextByChance(ids, readMemory().seen, this.random));
    if (act) await this.react(act, waiting.at);
  }

  private async react(act: Act, at: { x: number; y: number }) {
    const { director, machine } = this;
    if (!machine.send("react")) return;
    this.lastReaction = performance.now();
    const { stage } = director;
    const before = { cursor: { ...stage.cursor }, bubble: stage.bubble, tool: stage.tool, focus: stage.focus, marks: new Set(stage.marks.map((m) => m.id)) };
    stage.set({ bubble: "", tool: "arrow", focus: null });
    director.spot = at;
    // `between` is not called again meanwhile: the reaction is not interrupted by another one.
    const between = director.between;
    director.between = null;
    const { recorded } = this;
    try {
      await this.perform(act);
      see(act.id);
      await director.pause(300, 700);
      await director.moveTo(before.cursor);
    } finally {
      director.between = between;
      this.recorded = recorded;
    }
    stage.marks = stage.marks.filter((m) => before.marks.has(m.id));
    stage.set({ bubble: before.bubble, tool: before.tool, focus: before.focus });
    machine.send("reacted");
  }

  // ─── What she does ─────────────────────────────────────────

  /** Stop what she is doing now, whatever it is. The loop in `run` takes it from there. */
  private cutShort(reason: "takeover" | "reset" | "forbid") {
    this.waiting = null;
    if (!this.machine.send(reason)) return;
    this.director.interrupt(reason);
    this.director.tidy();
    if (reason === "forbid") this.director.stage.set({ visible: false, following: false });
  }

  /** Her recording if there is one, otherwise as written. */
  private async perform(act: Act) {
    const take = await loadTake(act.id);
    this.recorded = !!take && (take.anchor === "visitor" || this.director.has(take.anchor));
    if (take && this.recorded) await this.director.play(take);
    else await act.perform(this.director);
  }

  private async act(act: Act) {
    if (!this.machine.send("perform")) return;
    const { director } = this;
    this.current = act;
    const began = performance.now();
    director.touched.clear();
    const markSeen = () => {
      if (this.manual) return;
      see(act.id);
      if (act.kind === "scene") remember((m) => ({ sceneVisit: m.visits }));
    };
    const timer = setInterval(() => {
      if (!this.isPaused() && performance.now() - began > SEEN_AFTER_MS) {
        markSeen();
        clearInterval(timer);
      }
    }, 1000);
    try {
      if (act.kind === "reaction" && !act.id.startsWith("reaction-mine") && !act.id.startsWith("reaction-erased")) director.spot = this.director.visitor ?? { ...director.stage.cursor };
      await this.perform(act);
      this.recorded = false;
      await act.after?.(director);
      this.skipOwn();
      markSeen();
      this.machine.send("performed");
    } catch (e) {
      if (!(e instanceof Missing)) throw e;
      // The visitor deleted what she was working on.
      this.taken ??= [...director.touched.values()].find((s) => s.meta?.variationId === e.message) ?? null;
      this.cutShort("takeover");
      throw new Stopped("takeover");
    } finally {
      clearInterval(timer);
      this.current = null;
      this.recorded = false;
      if (!director.isGone) director.tidy();
    }
  }

  /** The rehearsal panel takes over, or gives back. */
  rehearse(on: boolean) {
    this.manual = on;
    if (!on) this.suspended = false;
  }

  /** While something is recorded she stands still. */
  suspend(on: boolean) {
    this.suspended = on;
    this.director.stage.set({ visible: !on && this.machine.state !== "off" && this.machine.state !== "away" });
  }

  setSpeed(speed: number) {
    this.director.speed = speed;
  }

  /** The rehearsal panel asks for one act. */
  play(act: Act) {
    this.manual = true;
    this.asked = act;
    if (this.current) this.cutShort("takeover");
  }

  fits(act: Act) {
    if (!this.kind || (act.pages !== "any" && !act.pages.includes(this.kind))) return false;
    const now = new Date();
    if (act.when && !act.when({ hour: now.getHours(), day: now.getDay(), memory: readMemory() })) return false;
    return act.anchor === "visitor" || [act.anchor].flat().some((name) => this.director.has(name));
  }

  /** Whether the visitor would see it. */
  private shows(act: Act) {
    return this.fits(act) && [act.anchor].flat().some((name) => this.director.sees(name));
  }

  private pick(): Act | null {
    const memory = readMemory();
    if (memory.sceneVisit < memory.visits) {
      const next = nextInOrder(scenes.map((s) => s.id), memory.seen);
      const scene = scenes.find((s) => s.id === next);
      if (scene && this.shows(scene)) return scene;
    }
    const pool = [...moments, offerGame].filter((m) => this.shows(m));
    const rare = pool.filter((m) => m.kind === "rare");
    const usual = pool.filter((m) => m.kind !== "rare");
    const from = rare.length && this.random() < RARE ? rare : usual;
    const id = nextByChance(from.map((m) => m.id), memory.seen, this.random);
    return from.find((m) => m.id === id) ?? null;
  }

  /** Waits while keeping an eye on the visitor. */
  private async rest(ms: number, until?: () => boolean) {
    const { director } = this;
    for (let left = ms; left > 0 && !until?.(); ) {
      const passed = await director.frame();
      left -= passed;
      if (director.stage.visible) {
        this.watchVisitor(passed);
        await this.answerVisitor();
      }
    }
  }

  /** One stay on the page: come in, do a few things, leave. */
  private async stayAWhile(first: boolean) {
    const { director, machine, random } = this;
    const called = () => this.asked !== null;
    if (!director.stage.visible && machine.state === "resting") {
      // Cut short in a scene in which she had stepped out.
      await director.enter();
    } else if (!director.stage.visible) {
      if (!this.manual) await this.rest(first ? 2_800 + random() * 2_200 : 70_000 + random() * 60_000, called);
      if (!machine.send("arrive")) return;
      await director.enter();
      machine.send("arrived");
      await this.rest(this.manual ? 200 : 900 + random() * 900, called);
    }
    for (let done = 0; done < (isSmall(this.editor) ? PER_STAY_SMALL : PER_STAY) || this.manual; ) {
      if (this.asked) {
        const act = this.asked;
        this.asked = null;
        await this.act(act);
        if (this.manual) continue;
        done++;
        await this.rest(9_000 + random() * 11_000, called);
        continue;
      }
      if (this.manual) {
        await this.rest(400, called);
        continue;
      }
      const act = this.pick();
      if (act) {
        await this.act(act);
        done++;
      }
      await this.rest(act ? 9_000 + random() * 11_000 : 1_500, called);
      // Nothing on this part of the page: look again when the visitor has moved on, but not forever.
      if (!act) done += 0.05;
    }
    if (machine.send("leave")) {
      await director.exit();
      machine.send("left");
      director.stage.set({ following: false });
    }
  }

  private async run() {
    const { director, machine } = this;
    let first = true;
    while (!this.stay.signal.aborted) {
      try {
        if (machine.state === "off") {
          director.carryOn();
          await this.idleUntilAllowed();
          first = true;
        }
        // Always at least a frame, so this loop can never hold up the page.
        await director.frame();
        await this.stayAWhile(first);
        first = false;
      } catch (e) {
        if (director.isGone) return;
        if (!(e instanceof Stopped)) {
          // Her cursor is an extra: if it breaks, it goes away and the canvas stays.
          console.error("Prerita's cursor stopped:", e);
          this.broken = true;
          this.cutShort("forbid");
          return;
        }
        director.carryOn();
        director.tidy();
        // Hands off for a moment before going on.
        if ((machine.state as State) !== "resting" || !director.stage.visible) {
          this.taken = null;
          continue;
        }
        try {
          await this.rest(this.asked || this.taken ? 200 : 900);
          if (this.asked) {
            this.taken = null;
            continue;
          }
          if (e.reason === "takeover") await this.answerTaken();
        } catch (again) {
          if (!(again instanceof Stopped)) throw again;
          // Interrupted once more: the loop starts over.
          if (director.isGone) return;
          director.carryOn();
          director.tidy();
        }
      }
    }
  }

  /** Nothing runs meanwhile. */
  private async idleUntilAllowed() {
    if (this.machine.state !== "off" || this.stay.signal.aborted) return;
    await new Promise<void>((done) => (this.wake = done));
    this.wake = null;
    // What sent her away is over by now.
    this.director.carryOn();
  }
}
