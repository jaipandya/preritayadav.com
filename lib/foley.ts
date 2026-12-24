import { DESK, DESK_FILE, KEYBOARD_FILE, KEY_SOUNDS, MARKER, PRESSES, PRESS_SECONDS, RELEASES, RELEASE_SECONDS, RUBS, rubbing, type DeskSoundName, type Rubber } from "./recordings";
import { sounds } from "./sounds";

/** The hand has stopped when no movement arrived for this long. */
const STILL_MS = 50;
/** Seconds the sound takes to follow the hand, and to die away when it stops. */
const FOLLOW = 0.032;
const FADE = 0.045;

/** A recording that is downloaded once, when it is about to be needed. Until then there is silence. */
class Recording {
  buffer: AudioBuffer | null = null;
  /** Seconds the browser put in front of the recording. Only for files that have the click at `MARKER`. */
  shift = 0;
  private loading: Promise<void> | null = null;

  constructor(private readonly file: string, private readonly marked = false) {}

  load(): Promise<void> {
    if (this.buffer || !sounds.enabled || typeof OfflineAudioContext === "undefined") return Promise.resolve();
    return (this.loading ??= this.fetch()
      // It stays silent. The next try may work.
      .catch(() => {})
      .finally(() => (this.loading = null)));
  }

  private async fetch() {
    const response = await fetch(this.file);
    if (!response.ok) return;
    // Decoding here needs no click or key first, unlike the context that plays.
    const buffer = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(await response.arrayBuffer());
    if (this.marked) this.shift = findMarker(buffer) - MARKER;
    this.buffer = buffer;
  }
}

/** Browsers disagree on how much silence an MP3 starts with. The click at a known moment shows it. */
function findMarker(buffer: AudioBuffer) {
  const samples = buffer.getChannelData(0);
  let loudest = 0;
  for (let i = 0; i < buffer.sampleRate * 0.18; i++) if (Math.abs(samples[i]) > Math.abs(samples[loudest])) loudest = i;
  return loudest / buffer.sampleRate;
}

/** One stroke: the recording runs under the hand, louder and a little brighter when it moves faster. */
class Stroke {
  private readonly source: AudioBufferSourceNode;
  private readonly tone: BiquadFilterNode;
  private readonly volume: GainNode;
  private readonly side: StereoPannerNode;

  constructor(private readonly context: AudioContext, output: AudioNode, private readonly kind: Rubber, buffer: AudioBuffer, private readonly level = 1) {
    const { loop, body, bright } = RUBS[kind];
    // Skip the silence an MP3 can start with.
    const loopStart = 0.1;
    this.source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart, loopEnd: loopStart + loop });
    const rumble = new BiquadFilterNode(context, { type: "highpass", frequency: 130, Q: 0.5 });
    const colour = new BiquadFilterNode(context, { type: "peaking", frequency: body, Q: 0.9, gain: 1.5 });
    this.tone = new BiquadFilterNode(context, { type: "lowpass", frequency: 1500, Q: 0.4 });
    const hiss = new BiquadFilterNode(context, { type: "lowpass", frequency: bright * 1.5, Q: 0.5 });
    this.volume = new GainNode(context, { gain: 0 });
    this.side = new StereoPannerNode(context);
    this.source.connect(rumble).connect(colour).connect(this.tone).connect(hiss).connect(this.volume).connect(this.side).connect(output);
    this.source.start(0, loopStart + Math.random() * loop);
  }

  move(speed: number, pressure: number, pan: number) {
    const { rate, cutoff, gain } = rubbing(this.kind, speed, pressure);
    this.set(this.source.playbackRate, rate);
    this.set(this.tone.frequency, cutoff);
    this.set(this.volume.gain, gain * this.level);
    this.set(this.side.pan, pan);
  }

  still() {
    this.set(this.volume.gain, 0, FADE);
  }

  end() {
    this.still();
    this.source.stop(this.context.currentTime + 0.4);
  }

  private set(param: AudioParam, value: number, seconds = FOLLOW) {
    param.cancelScheduledValues(this.context.currentTime);
    param.setTargetAtTime(value, this.context.currentTime, seconds);
  }
}

type Point = { x: number; y: number };
/** Sound comes a little from the side it is made on. */
const panOf = (x: number) => Math.max(-1, Math.min(1, (x / window.innerWidth) * 2 - 1)) * 0.35;

/** Chalk or an eraser in the hand. One stroke at a time: down, move, up. */
class Hand {
  private readonly recordings = { chalk: new Recording(RUBS.chalk.file), eraser: new Recording(RUBS.eraser.file) };
  private kind: Rubber | null = null;
  private stroke: Stroke | null = null;
  private last = { x: 0, y: 0, at: 0 };
  private speed = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** `level` turns it down, for someone working further away. */
  constructor(private readonly level = 1) {}

  /** The tool was picked up. */
  ready(kind: Rubber) {
    void this.recordings[kind].load();
  }

  down(kind: Rubber, point: Point) {
    // Someone else's hand: nothing to hear, so nothing to download, until the visitor has done something.
    if (this.level < 1 && !sounds.unlocked) return;
    this.up();
    this.ready(kind);
    this.kind = kind;
    this.last = { ...point, at: performance.now() };
    this.speed = 0;
    this.begin();
  }

  private begin() {
    const { kind } = this;
    if (!kind || !this.recordings[kind].buffer) return;
    sounds.use((context, output) => {
      // It may have ended, or begun, while the sound was starting up.
      if (this.kind === kind && !this.stroke) this.stroke = new Stroke(context, output, kind, this.recordings[kind].buffer!, this.level);
    });
  }

  move(point: Point, pressure = 0.5) {
    if (!this.kind) return;
    if (!sounds.enabled) return this.up();
    const now = performance.now();
    const dt = now - this.last.at;
    // Some mice report every millisecond: too short to measure a speed.
    if (dt < 7) return;
    const v = Math.hypot(point.x - this.last.x, point.y - this.last.y) / Math.min(dt, STILL_MS);
    this.last = { ...point, at: now };
    this.speed += (v - this.speed) * 0.4;
    sounds.keepAwake();
    if (!this.stroke) this.begin();
    this.stroke?.move(this.speed, pressure, panOf(point.x));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.speed = 0;
      this.stroke?.still();
    }, STILL_MS);
  }

  up() {
    clearTimeout(this.timer);
    this.kind = null;
    this.stroke?.end();
    this.stroke = null;
  }
}

export const hand = new Hand();
/** Prerita's cursor draws too (lib/cursor), quieter than the visitor. */
export const otherHand = new Hand(0.35);

/** Which key it is, from its place on the keyboard. Some phone keyboards only tell the letter. */
function codeOf(e: KeyboardEvent): string | null {
  if (e.code) return KEY_SOUNDS.has(e.code) ? e.code : null;
  if (/^[a-z]$/i.test(e.key)) return `Key${e.key.toUpperCase()}`;
  if (/^\d$/.test(e.key)) return `Digit${e.key}`;
  if (e.key === " ") return "Space";
  return KEY_SOUNDS.has(e.key) ? e.key : null;
}

/** A mechanical keyboard. Every key has its own sound, going down and coming back up. */
class Keyboard {
  private readonly held = new Set<string>();
  private readonly recording = new Recording(KEYBOARD_FILE, true);

  /** Someone is about to type. */
  ready() {
    void this.recording.load();
  }

  down(e: KeyboardEvent) {
    const code = codeOf(e);
    // A key held down repeats its letter, but only lands once.
    if (!code || e.repeat || this.held.has(code)) return;
    this.held.add(code);
    this.play(code, true);
  }

  up(e: KeyboardEvent) {
    const code = codeOf(e);
    if (code && this.held.delete(code)) this.play(code, false);
  }

  /** One letter typed by Prerita's cursor (lib/cursor), quieter than the visitor. */
  tap(letter: string) {
    if (!sounds.unlocked) return;
    const code = letter === "\b" ? "Backspace" : codeOf({ code: "", key: letter } as KeyboardEvent);
    if (!code) return;
    this.play(code, true, 0.35);
    setTimeout(() => this.play(code, false, 0.35), 60 + Math.random() * 40);
  }

  /** The page lost the keyboard, so the keys coming up will not be seen. */
  forget() {
    this.held.clear();
  }

  private play(code: string, down: boolean, level = 1) {
    this.ready();
    const { buffer, shift } = this.recording;
    const key = KEY_SOUNDS.get(code);
    if (!buffer || !key) return;
    const at = shift + (down ? PRESSES[key.press] : RELEASES[key.release]);
    sounds.use((context, output) => {
      // A finger never lands the same way twice.
      const source = new AudioBufferSourceNode(context, { buffer, playbackRate: key.rate * (0.988 + Math.random() * 0.024) });
      const volume = new GainNode(context, { gain: level * (down ? 0.42 : 0.17) * (0.85 + Math.random() * 0.3) });
      source.connect(volume).connect(new StereoPannerNode(context, { pan: key.pan })).connect(output);
      source.start(0, at, down ? PRESS_SECONDS : RELEASE_SECONDS);
    });
  }
}

export const keyboard = new Keyboard();

/** Later than this after a press, a sound no longer belongs to it. */
const LATE_MS = 250;

/** Paper, wood and pencils: the sounds of links, buttons and tools. */
class Desk {
  private readonly recording = new Recording(DESK_FILE, true);
  private turn = 0;

  /** Someone is about to press something. */
  ready() {
    void this.recording.load();
  }

  play(name: DeskSoundName) {
    if (!sounds.enabled) return;
    const pressed = performance.now();
    void this.recording.load().then(() => {
      const { buffer, shift } = this.recording;
      if (!buffer || performance.now() - pressed > LATE_MS) return;
      const { takes, loud } = DESK[name];
      const [start, seconds] = takes[this.turn++ % takes.length];
      sounds.use((context, output) => {
        // Never exactly the same twice.
        const source = new AudioBufferSourceNode(context, { buffer, playbackRate: 0.96 + Math.random() * 0.08 });
        source.connect(new GainNode(context, { gain: loud * (0.9 + Math.random() * 0.2) })).connect(output);
        source.start(0, shift + start, seconds);
      });
    });
  }
}

export const desk = new Desk();
