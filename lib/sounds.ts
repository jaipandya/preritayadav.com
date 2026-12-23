// Fire-and-forget singleton. Safe from React and non-React code alike.
type SoundType =
  | "tool" | "undo" | "redo" | "reset"
  | "mute" | "unmute"
  | "navigate" | "menu"
  | "type" | "draw" | "erase"
  | "select" | "text-begin";

const VOLUMES: Record<SoundType, number> = {
  tool: 0.35,
  undo: 0.40,
  redo: 0.40,
  reset: 0.45,
  mute: 0.35,
  unmute: 0.35,
  navigate: 0.36,
  menu: 0.26,
  type: 0.25,
  draw: 0.40,
  erase: 0.35,
  select: 0.35,
  "text-begin": 0.35,
};

const STORAGE_KEY = "sounds-enabled";
/** Most copies of one sound that can overlap (quick typing, drawing). */
const MAX_OVERLAP = 4;

class SoundManager {
  private _enabled: boolean;
  private _players: Partial<Record<SoundType, HTMLAudioElement[]>> = {};
  private _lastType = 0;
  private _lastDraw = 0;

  constructor() {
    this._enabled = true;
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) this._enabled = stored === "true";
    }
  }

  get enabled() { return this._enabled; }

  toggle() {
    this._enabled = !this._enabled;
    if (typeof window !== "undefined")
      localStorage.setItem(STORAGE_KEY, String(this._enabled));
    return this._enabled;
  }

  /** An audio element for this sound that is not playing, or the one that started first once enough overlap. */
  private player(type: SoundType): HTMLAudioElement {
    const players = (this._players[type] ??= []);
    let player = players.find((p) => p.paused || p.ended);
    if (!player && players.length < MAX_OVERLAP) {
      player = new Audio(`/sounds/${type}.mp3`);
      player.volume = VOLUMES[type];
    } else if (player) {
      players.splice(players.indexOf(player), 1);
    } else {
      player = players.shift()!;
    }
    // Last in the list is the one that started last.
    players.push(player);
    return player;
  }

  prime(type: SoundType) {
    if (typeof window === "undefined") return;
    if (!this._players[type]) this.player(type).preload = "auto";
  }

  play(type: SoundType) {
    if (!this._enabled || typeof window === "undefined") return;
    if (type === "type") {
      const now = Date.now();
      if (now - this._lastType < 60) return;
      this._lastType = now;
    }
    if (type === "draw" || type === "erase") {
      const now = Date.now();
      if (now - this._lastDraw < 120) return;
      this._lastDraw = now;
    }
    const player = this.player(type);
    player.currentTime = 0;
    // Browsers refuse sound before the first click or key: silence is fine.
    player.play().catch(() => {});
  }
}

export const sounds = new SoundManager();

/** Wraps a click handler to play a sound before the action. */
export function withSound(type: SoundType, fn: () => void): () => void {
  return () => { sounds.play(type); fn(); };
}
