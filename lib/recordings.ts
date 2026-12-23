/**
 * The recordings behind the sounds of drawing, erasing and typing, and how they are played. All are real, and CC0
 * (free to use for anything). lib/foley.ts plays them.
 *
 * - chalk.mp3: "Chalk writing on blackboard" by 16G_Panska_Neuer_Jiri, https://freesound.org/s/498119/
 * - eraser.mp3: "Eraser" by VithorMoraes, https://freesound.org/s/391347/
 * - keyboard.mp3: "Keyboard clicking typing Cherry Red Mechanical" by handygaber, https://freesound.org/s/499773/,
 *   cut into single keys by Mechanify, https://github.com/abraraltaf92/mechanify
 * - desk.mp3: things on a desk, for links, buttons and tools. From https://freesound.org/s/<number>/:
 *   page 442858 (qubodup) and 397548 (LilMati), slide 730078 (brokenmachinery), fold 470189 (Atrius1),
 *   tap 500926 (husamalhomsi), wood 186404 (LloydEvans09), pencil 607073 (radioscoopfi), soft 29805 (stomachache),
 *   click 323744 (Reitanna), switch 788643 (Philip_Berger), flick 140459 (afleetingspeck), crush 82375 (gynation),
 *   crumple 106127 (j1987), block 555545 (stwime)
 *
 * Chalk and eraser are the steady parts of a stroke, joined into one long rub of even loudness: the hand decides how
 * loud it is. The keys are slowed a little and warmed, so they are deep rather than clicky.
 */

// ─── Chalk and eraser ────────────────────────────────────────

export type Rubber = "chalk" | "eraser";

type Rub = {
  file: string;
  /** Seconds until the recording repeats. The file runs on a little longer, so the repeat has no seam. */
  loop: number;
  /** The recording's own colour: a gentle lift around this pitch, in Hz. */
  body: number;
  /** How bright it may get, in Hz. Lower is softer. */
  bright: number;
  loud: number;
};

/** `bright` and `loud` were chosen by ear. */
export const RUBS: Record<Rubber, Rub> = {
  chalk: { file: "/sounds/chalk.mp3", loop: 4.66188, body: 820, bright: 2756, loud: 0.305 },
  eraser: { file: "/sounds/eraser.mp3", loop: 3.18938, body: 460, bright: 3743, loud: 0.383 },
};

/**
 * How a rub follows the hand. `speed` is in screen pixels per ms: 0.3 is careful, 1 normal, 3 fast. Past a normal speed
 * it hardly gets brighter, and a fast scribble is a little softer, so it stays easy on the ears.
 */
export function rubbing(kind: Rubber, speed: number, pressure = 0.5) {
  const v = Math.max(0, speed);
  const quick = 1 - Math.exp(-v / 0.9);
  const ease = 1 / (1 + 0.16 * Math.max(0, v - 1.2));
  const push = 0.6 + 0.8 * Math.min(1, pressure);
  return {
    rate: 0.9 + 0.16 * quick,
    cutoff: RUBS[kind].bright * (0.62 + 0.45 * quick),
    // Below a crawl there is nothing to hear.
    gain: v < 0.015 ? 0 : RUBS[kind].loud * (v / (v + 0.45)) * ease * push,
  };
}

// ─── Keyboard ────────────────────────────────────────────────

export const KEYBOARD_FILE = "/sounds/keyboard.mp3";
/** A click at this time (seconds) in keyboard.mp3 and desk.mp3. Browsers disagree on how much silence an MP3 starts with. */
export const MARKER = 0.1;
export const PRESS_SECONDS = 0.17;
export const RELEASE_SECONDS = 0.13;
/** Where each recording starts, in seconds, from deep to bright. */
export const PRESSES = [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3, 2.5, 2.7, 2.9, 3.1, 3.3, 3.5, 3.7, 3.9, 4.1, 4.3, 4.5, 4.7];
export const RELEASES = [4.9, 5.06, 5.22, 5.38, 5.54, 5.7, 5.86, 6.02, 6.18, 6.34, 6.5, 6.66, 6.82];

const letters = (codes: string) => codes.split("").map((c): [string, number] => [/\d/.test(c) ? `Digit${c}` : `Key${c}`, 1]);

/** The keyboard, row by row, with the width of each key. */
const ROWS: Array<Array<[code: string, size: number]>> = [
  [["Backquote", 1], ...letters("1234567890"), ["Minus", 1], ["Equal", 1], ["Backspace", 2]],
  [["Tab", 1.5], ...letters("QWERTYUIOP"), ["BracketLeft", 1], ["BracketRight", 1], ["Backslash", 1.5]],
  [["CapsLock", 1.75], ...letters("ASDFGHJKL"), ["Semicolon", 1], ["Quote", 1], ["Enter", 2.25]],
  [["ShiftLeft", 2.25], ...letters("ZXCVBNM"), ["Comma", 1], ["Period", 1], ["Slash", 1], ["ShiftRight", 2.75]],
  [["ControlLeft", 1.25], ["MetaLeft", 1.25], ["AltLeft", 1.25], ["Space", 6.25], ["AltRight", 1.25], ["ArrowLeft", 1], ["ArrowDown", 1], ["ArrowUp", 1], ["ArrowRight", 1]],
];

type KeySound = {
  press: number;
  release: number;
  /** Playback speed: lower is deeper. */
  rate: number;
  /** Where it is heard, from -1 (left) to 1 (right). */
  pan: number;
};

/**
 * Which recording each key plays. Wide keys get the deepest. The others are dealt out so that keys next to each other
 * differ, and two keys that share a recording play it at a different pitch.
 */
export const KEY_SOUNDS: ReadonlyMap<string, KeySound> = (() => {
  const sounds = new Map<string, KeySound>();
  let dealt = 0;
  for (const [row, keys] of ROWS.entries()) {
    let left = 0;
    for (const [code, size] of keys) {
      const x = (left + size / 2) / 15;
      left += size;
      const n = sounds.size;
      const wide = size >= 1.75;
      const press = wide ? n % 4 : (dealt * 7) % PRESSES.length;
      const round = Math.floor(dealt / PRESSES.length);
      if (!wide) dealt++;
      // The plate under the keys bends most in the middle, so keys there are a little deeper.
      const place = 0.1 * Math.abs(x - 0.5) - 0.012 * (row - 2);
      const rate = code === "Space" ? 0.78 : wide ? 0.86 + n * 0.0007 : 0.95 + place + round * 0.045 + (n % 5) * 0.003 + n * 0.0002;
      sounds.set(code, { press, release: (n * 5) % RELEASES.length, rate, pan: (x - 0.5) * 0.5 });
    }
  }
  return sounds;
})();

// ─── Things on a desk ────────────────────────────────────────

export const DESK_FILE = "/sounds/desk.mp3";

type DeskSound = {
  /** Start and length in the file, in seconds. With more than one, they take turns. */
  takes: number[][];
  loud: number;
};

/** All were brought to the same loudness first, so `loud` compares them directly. */
export const DESK = {
  page: { takes: [[0.2, 0.45], [0.71, 0.287]], loud: 0.55 },
  slide: { takes: [[1.0567, 0.36]], loud: 0.45 },
  fold: { takes: [[1.4767, 0.111]], loud: 0.42 },
  tap: { takes: [[1.6478, 0.035]], loud: 0.5 },
  wood: { takes: [[1.7425, 0.135]], loud: 0.45 },
  pencil: { takes: [[1.938, 0.3]], loud: 0.38 },
  soft: { takes: [[2.298, 0.097]], loud: 0.7 },
  click: { takes: [[2.4546, 0.042]], loud: 0.34 },
  switch: { takes: [[2.5568, 0.112]], loud: 0.42 },
  flick: { takes: [[2.7289, 0.161]], loud: 0.45 },
  crush: { takes: [[2.9504, 0.145]], loud: 0.45 },
  crumple: { takes: [[3.1551, 0.6]], loud: 0.5 },
  block: { takes: [[3.8151, 0.076]], loud: 0.4 },
} satisfies Record<string, DeskSound>;

export type DeskSoundName = keyof typeof DESK;
