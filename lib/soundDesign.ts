/**
 * The interface sounds, computed instead of stored: small wooden taps and plucks, tuned to one scale (D major
 * pentatonic) so any two sound right after each other. Pure functions, so tests can measure them; lib/sounds.ts plays them.
 *
 * - The energy sits between about 300 and 3000 Hz, which phone and laptop speakers can reproduce.
 * - Every tone starts and ends at silence on a curve, so nothing clicks.
 * - Sounds that repeat quickly (typing, drawing) have several takes, so they do not sound like a machine gun.
 */

export type SoundType =
  | "tool" | "undo" | "redo" | "reset"
  | "mute" | "unmute"
  | "navigate" | "menu" | "menu-close"
  | "type" | "draw" | "erase"
  | "select" | "text-begin";

type Tone = {
  hz: number;
  /** Seconds after the start. */
  at?: number;
  gain?: number;
  /** Seconds until the tone has fallen to about a third. */
  decay: number;
  /** 0 is a pure tone, 1 is bright wood. */
  bright?: number;
};
type Brush = {
  at?: number;
  gain: number;
  seconds: number;
  /** Centre and width of the band of noise. */
  hz: number;
  q: number;
  /** Part of the length spent fading in. Small is a tap, a half is a stroke. */
  rise: number;
};
type Design = {
  /** Loudest sample, 0 to 1. Sets how loud the sound is next to the others. */
  peak: number;
  tones?: Tone[];
  brushes?: Brush[];
  /** How many different takes to make. */
  takes?: number;
  /** Amount of room around the sound. */
  room?: number;
};

const D4 = 293.66, A4 = 440, B4 = 493.88, D5 = 587.33, E5 = 659.26, FS5 = 739.99, A5 = 880, B5 = 987.77;

/** The soft contact of a mallet, under every tone. */
const tap = (gain: number, at = 0): Brush => ({ at, gain, seconds: 0.012, hz: 1800, q: 0.8, rise: 0.12 });

export const SOUND_DESIGNS: Record<SoundType, Design> = {
  // Two notes going up to open, the same two going down to close.
  menu: { peak: 0.17, tones: [{ hz: D5, decay: 0.035, gain: 0.7 }, { hz: A5, at: 0.045, decay: 0.06 }], brushes: [tap(0.25)] },
  "menu-close": { peak: 0.13, tones: [{ hz: A5, decay: 0.03, gain: 0.8 }, { hz: D5, at: 0.04, decay: 0.05 }], brushes: [tap(0.2)] },
  // One round note with its octave below: arriving somewhere.
  navigate: { peak: 0.19, tones: [{ hz: D5, decay: 0.07 }, { hz: D4, decay: 0.055, gain: 0.45, bright: 0 }], brushes: [tap(0.3)] },
  tool: { peak: 0.16, tones: [{ hz: FS5, decay: 0.022, bright: 0.7 }], brushes: [tap(0.45)], room: 0.12 },
  select: { peak: 0.12, tones: [{ hz: E5, decay: 0.028 }], brushes: [tap(0.2)], room: 0.12 },
  "text-begin": { peak: 0.12, tones: [{ hz: B5, decay: 0.03 }], brushes: [tap(0.25)], room: 0.12 },
  undo: { peak: 0.16, tones: [{ hz: FS5, decay: 0.03, gain: 0.8 }, { hz: B4, at: 0.05, decay: 0.05 }], brushes: [tap(0.2)] },
  redo: { peak: 0.16, tones: [{ hz: B4, decay: 0.03, gain: 0.8 }, { hz: FS5, at: 0.05, decay: 0.05 }], brushes: [tap(0.2)] },
  reset: {
    peak: 0.18,
    tones: [{ hz: A5, decay: 0.03, gain: 0.7 }, { hz: FS5, at: 0.05, decay: 0.03, gain: 0.8 }, { hz: D5, at: 0.1, decay: 0.08 }],
    brushes: [tap(0.2)],
  },
  mute: { peak: 0.15, tones: [{ hz: D5, decay: 0.03, gain: 0.8 }, { hz: A4, at: 0.05, decay: 0.045, bright: 0 }], brushes: [tap(0.15)] },
  unmute: { peak: 0.16, tones: [{ hz: A4, decay: 0.03, gain: 0.8 }, { hz: D5, at: 0.05, decay: 0.07 }], brushes: [tap(0.2)] },
  type: { peak: 0.1, tones: [{ hz: 330, decay: 0.008, gain: 0.5, bright: 0 }], brushes: [{ gain: 0.8, seconds: 0.016, hz: 1500, q: 0.9, rise: 0.08 }], takes: 5, room: 0.05 },
  // Pencil on paper, and the softer, lower rub of an eraser.
  draw: { peak: 0.05, brushes: [{ gain: 1, seconds: 0.11, hz: 2600, q: 0.8, rise: 0.4 }], takes: 5, room: 0 },
  erase: { peak: 0.08, brushes: [{ gain: 1, seconds: 0.15, hz: 850, q: 0.7, rise: 0.45 }], takes: 5, room: 0 },
};

/** Overtones of a wooden bar: [times the note, loudness, times the decay]. The high ones die away first. */
const WOOD = [[2.76, 0.18, 0.35], [3.93, 0.1, 0.22], [5.4, 0.05, 0.12]];
const ATTACK = 0.0025;
const RELEASE = 0.012;
/** Early reflections of a small room: [seconds, loudness], different for each ear. */
const ROOM = [[[0.011, 0.5], [0.019, 0.32], [0.031, 0.18]], [[0.013, 0.48], [0.023, 0.3], [0.037, 0.16]]];

/** Repeatable noise, so a sound is the same on every visit. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1;
  };
}

const smooth = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

function addTone(out: Float32Array, rate: number, { hz, at = 0, gain = 1, decay, bright = 0.45 }: Tone) {
  const start = Math.round(at * rate);
  const partials = [[1, 1, 1], ...WOOD.map(([ratio, loud, fade]) => [ratio, loud * bright, fade])];
  for (const [ratio, loud, fade] of partials) {
    const step = (2 * Math.PI * hz * ratio) / rate;
    // Above what the device can play, a tone would fold back as noise.
    if (step > Math.PI * 0.9) continue;
    for (let i = start; i < out.length; i++) {
      const t = (i - start) / rate;
      out[i] += Math.sin(step * (i - start)) * gain * loud * smooth(t / ATTACK) * Math.exp(-t / (decay * fade));
    }
  }
}

function addBrush(out: Float32Array, rate: number, { at = 0, gain, seconds, hz, q, rise }: Brush, noise: () => number) {
  // Second order band pass (Robert Bristow-Johnson's audio EQ cookbook).
  const w = (2 * Math.PI * hz) / rate, alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
  const b = alpha / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - alpha) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const start = Math.round(at * rate), n = Math.round(seconds * rate);
  for (let i = 0; i < n && start + i < out.length; i++) {
    const x = noise(), y = b * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    const t = i / n;
    out[start + i] += y * gain * (t < rise ? smooth(t / rise) : smooth((1 - t) / (1 - rise)));
  }
}

/** Left and right channel of one take of a sound, for a device that plays `rate` samples a second. */
export function renderSound(type: SoundType, rate: number, take = 0): [Float32Array, Float32Array] {
  const { peak, tones = [], brushes = [], room = 0.22 } = SOUND_DESIGNS[type];
  const noise = random(1 + take * 7919);
  const vary = take ? 1 + noise() * 0.05 : 1;
  const end = Math.max(...tones.map((t) => (t.at ?? 0) + t.decay * 6), ...brushes.map((b) => (b.at ?? 0) + b.seconds));
  const dry = new Float32Array(Math.ceil((end + (room ? 0.04 : 0) + RELEASE) * rate));
  for (const tone of tones) addTone(dry, rate, { ...tone, hz: tone.hz * vary });
  for (const brush of brushes) addBrush(dry, rate, { ...brush, hz: brush.hz * vary }, noise);

  const channels = ROOM.map((reflections) => {
    const out = dry.slice();
    for (const [seconds, loud] of reflections) {
      const delay = Math.round(seconds * rate);
      // Walls take the brightness out of a reflection.
      let soft = 0;
      for (let i = delay; i < out.length; i++) out[i] += (soft += (dry[i - delay] - soft) * Math.min(1, 9000 / rate)) * loud * room;
    }
    return out;
  }) as [Float32Array, Float32Array];

  let loudest = 0;
  for (const channel of channels) for (const s of channel) loudest = Math.max(loudest, Math.abs(s));
  const release = Math.round(RELEASE * rate);
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i++) channel[i] *= (peak / loudest) * smooth((channel.length - 1 - i) / release);
  }
  return channels;
}
