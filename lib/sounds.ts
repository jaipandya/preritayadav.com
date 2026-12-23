import { SOUND_DESIGNS, renderSound, type SoundType } from "./soundDesign";

const STORAGE_KEY = "sounds-enabled";
/** Fastest repeat, in ms, of sounds that follow typing and dragging. */
const MIN_GAP: Partial<Record<SoundType, number>> = { type: 40, draw: 90, erase: 110 };
/** The sound card is let go after this long without a sound, which saves battery. */
const IDLE_MS = 20_000;
/** A sound that could not start within this time would no longer fit the action. */
const LATE_MS = 150;
const GESTURES = ["pointerup", "touchend", "keydown"] as const;

/**
 * Plays the interface sounds (lib/soundDesign.ts) with the Web Audio API: no files to load, no delay.
 * One audio context for the whole visit. Browsers only allow it after a click, tap or key, so it is made then.
 */
class SoundManager {
  private _enabled = true;
  private context?: AudioContext;
  private output?: AudioNode;
  private takes = new Map<SoundType, AudioBuffer[]>();
  private last = new Map<SoundType, number>();
  private idle?: ReturnType<typeof setTimeout>;

  constructor() {
    if (typeof window === "undefined") return;
    try {
      this._enabled = localStorage.getItem(STORAGE_KEY) !== "false";
    } catch {
      // Blocked storage: sound is on, and the choice lasts for this page.
    }
    // A finger going down does not count as a gesture yet, only lifting it does. This unlocks sound for the next one.
    const unlock = () => {
      if (this._enabled) void this.wake();
      if (this.context) for (const name of GESTURES) document.removeEventListener(name, unlock, true);
    };
    for (const name of GESTURES) document.addEventListener(name, unlock, true);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void this.context?.suspend().catch(() => {});
    });
  }

  get enabled() { return this._enabled; }

  toggle() {
    this._enabled = !this._enabled;
    try {
      localStorage.setItem(STORAGE_KEY, String(this._enabled));
    } catch {
      // See the constructor.
    }
    return this._enabled;
  }

  /** The running audio context, or undefined while the browser does not allow sound. */
  private async wake(): Promise<AudioContext | undefined> {
    if (!this.context) {
      if (typeof AudioContext === "undefined" || navigator.userActivation?.hasBeenActive === false) return;
      // On iPhones: mix with music that is playing, and stay quiet when the phone is on silent.
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "ambient";
      this.context = new AudioContext({ latencyHint: "interactive" });
      // Evens out the peaks when several sounds overlap.
      const limiter = new DynamicsCompressorNode(this.context, { threshold: -12, knee: 6, ratio: 8, attack: 0.002, release: 0.08 });
      limiter.connect(this.context.destination);
      this.output = limiter;
    }
    clearTimeout(this.idle);
    this.idle = setTimeout(() => void this.context?.suspend().catch(() => {}), IDLE_MS);
    if (this.context.state !== "running") await this.context.resume().catch(() => {});
    return this.context.state === "running" ? this.context : undefined;
  }

  private buffer(context: AudioContext, type: SoundType): AudioBuffer {
    let takes = this.takes.get(type);
    if (!takes) {
      takes = Array.from({ length: SOUND_DESIGNS[type].takes ?? 1 }, (_, take) => {
        const channels = renderSound(type, context.sampleRate, take);
        const buffer = context.createBuffer(2, channels[0].length, context.sampleRate);
        channels.forEach((samples, i) => buffer.getChannelData(i).set(samples));
        return buffer;
      });
      this.takes.set(type, takes);
    }
    // Go round the takes, so the same one never plays twice in a row.
    takes.push(takes.shift()!);
    return takes[0];
  }

  play(type: SoundType) {
    if (!this._enabled || typeof window === "undefined") return;
    const asked = performance.now();
    if (asked - (this.last.get(type) ?? -Infinity) < (MIN_GAP[type] ?? 0)) return;
    this.last.set(type, asked);
    void this.wake().then((context) => {
      if (!context || performance.now() - asked > LATE_MS) return;
      const source = new AudioBufferSourceNode(context, { buffer: this.buffer(context, type) });
      source.connect(this.output!);
      source.start();
    });
  }
}

export const sounds = new SoundManager();

/** Wraps a click handler to play a sound before the action. */
export function withSound(type: SoundType, fn: () => void): () => void {
  return () => { sounds.play(type); fn(); };
}
