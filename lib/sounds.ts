const STORAGE_KEY = "sounds-enabled";
/** The sound card is let go after this long without a sound, which saves battery. */
const IDLE_MS = 20_000;
/** A sound that could not start within this time would no longer fit the action. */
const LATE_MS = 150;
const GESTURES = ["pointerup", "touchend", "keydown"] as const;

/**
 * Turns sound on and off, and holds the Web Audio output that lib/foley.ts plays through.
 * One audio context for the whole visit. Browsers only allow it after a click, tap or key, so it is made then.
 */
class SoundManager {
  private _enabled = true;
  private context?: AudioContext;
  private output?: AudioNode;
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

  /** The visitor has clicked, tapped or typed, so the browser allows sound. */
  get unlocked() { return this.context !== undefined; }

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
    this.keepAwake();
    if (this.context.state !== "running") await this.context.resume().catch(() => {});
    return this.context.state === "running" ? this.context : undefined;
  }

  /** Something is still sounding: start counting to `IDLE_MS` again. */
  keepAwake() {
    clearTimeout(this.idle);
    this.idle = setTimeout(() => void this.context?.suspend().catch(() => {}), IDLE_MS);
  }

  /** Make a sound now, if sound is on and the browser allows it. Connect it to `output`. */
  use(make: (context: AudioContext, output: AudioNode) => void) {
    if (!this._enabled || typeof window === "undefined") return;
    const asked = performance.now();
    void this.wake().then((context) => {
      if (context && performance.now() - asked <= LATE_MS) make(context, this.output!);
    });
  }
}

export const sounds = new SoundManager();
