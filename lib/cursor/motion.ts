/** How a hand moves and types. No DOM in here, and all chance comes from `random`, so it can be tested. */
import type { Vec } from "@/lib/canvas";

export type Random = () => number;

/** A repeatable stream of numbers from 0 to 1 (mulberry32). */
export function randomFrom(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

export type Move = { ms: number; at: (ms: number) => Vec };

/** One reach: slow, fast, slow, a little bent, and faster at the start than at the end like a real one. */
function reach(from: Vec, to: Vec, random: Random, ms: number): Move {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const bend = (random() - 0.5) * 0.24;
  const middle = { x: from.x + dx * 0.45 - dy * bend, y: from.y + dy * 0.45 + dx * bend };
  const phase = random() * 6;
  return {
    ms,
    at(now) {
      const t = clamp(now / ms, 0, 1);
      if (t === 1) return { ...to };
      const u = t ** 0.86;
      const s = u * u * u * (10 - 15 * u + 6 * u * u);
      const shake = Math.sin(t * Math.PI) * Math.min(1.2, Math.hypot(dx, dy) / 150);
      return {
        x: (1 - s) ** 2 * from.x + 2 * s * (1 - s) * middle.x + s * s * to.x + Math.sin(now / 37 + phase) * shake,
        y: (1 - s) ** 2 * from.y + 2 * s * (1 - s) * middle.y + s * s * to.y + Math.cos(now / 43 + phase) * shake,
      };
    },
  };
}

/** From one point to another. Far targets take longer, and are often missed by a little and then corrected. */
export function planMove(from: Vec, to: Vec, random: Random): Move {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance < 0.5) return { ms: 1, at: () => ({ ...to }) };
  const ms = clamp((170 + 135 * Math.log2(distance / 18 + 1)) * (0.85 + random() * 0.4), 140, 1500);
  if (distance < 160 || random() > 0.6) return reach(from, to, random, ms);
  const past = 5 + random() * 12;
  const miss = {
    x: to.x + ((to.x - from.x) / distance) * past + (random() - 0.5) * 8,
    y: to.y + ((to.y - from.y) / distance) * past + (random() - 0.5) * 8,
  };
  const first = reach(from, miss, random, ms);
  const rest = 50 + random() * 90;
  const second = reach(miss, to, random, 130 + random() * 130);
  return {
    ms: first.ms + rest + second.ms,
    at: (now) => (now >= first.ms + rest + second.ms ? { ...to } : now < first.ms + rest ? first.at(now) : second.at(now - first.ms - rest)),
  };
}

export type Key = { wait: number; key: string };
export const BACKSPACE = "\b";

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
function neighbour(letter: string, random: Random) {
  const row = ROWS.find((r) => r.includes(letter));
  if (!row) return null;
  const i = row.indexOf(letter);
  return row[i === 0 ? 1 : i === row.length - 1 || random() < 0.5 ? i - 1 : i + 1];
}

/** The keys pressed to type a text, with typing mistakes that are noticed and fixed. */
export function planTyping(text: string, random: Random, mistakes = 0.025): Key[] {
  const keys: Key[] = [];
  // Close to log-normal: mostly quick, now and then slow.
  const pace = () => 62 * Math.exp((random() + random() + random() - 1.5) * 0.75);
  const letters = [...text];
  for (let i = 0; i < letters.length; i++) {
    const before = letters[i - 1];
    let wait = pace();
    if (before === " ") wait += random() < 0.14 ? 160 + random() * 340 : 25;
    if (before && /[.,!?\n]/.test(before)) wait += 140 + random() * 260;
    const wrong = /[a-z]/.test(letters[i]) && random() < mistakes ? neighbour(letters[i], random) : null;
    if (wrong) {
      keys.push({ wait, key: wrong });
      // It often takes a letter or two to notice.
      const late = Math.min(Math.floor(random() * 3), letters.length - i - 1);
      for (let j = 1; j <= late; j++) keys.push({ wait: pace(), key: letters[i + j] });
      for (let j = 0; j <= late; j++) keys.push({ wait: j === 0 ? 220 + random() * 220 : 75 + random() * 40, key: BACKSPACE });
      wait = 110 + random() * 120;
    }
    keys.push({ wait, key: letters[i] });
  }
  return keys;
}

/** Points close together along a line through `points`, for drawing it bit by bit. A little uneven, like a hand. */
export function planStroke(points: Vec[], random: Random, step = 4): Vec[] {
  if (points.length < 2) return points.map((p) => ({ ...p }));
  const out: Vec[] = [];
  const a = random() * 6;
  const b = random() * 6;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const n = Math.max(1, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const curve = (q: "x" | "y") =>
        0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t ** 3);
      const j = out.length;
      out.push({ x: curve("x") + Math.sin(j / 5 + a) * 0.6, y: curve("y") + Math.cos(j / 6 + b) * 0.6 });
    }
  }
  out.push({ ...points[points.length - 1] });
  return out;
}

export function circle(cx: number, cy: number, rx: number, ry = rx): Vec[] {
  // A bit more than once around, and not closing exactly.
  return Array.from({ length: 15 }, (_, i) => {
    const angle = -2 + (i / 13) * Math.PI * 2;
    const grow = 1 + i * 0.006;
    return { x: cx + Math.cos(angle) * rx * grow, y: cy + Math.sin(angle) * ry * grow };
  });
}

export type Sample = Vec & { at: number };

/** Where the pointer stayed longest: the first sign that someone is not sure. Null if it never stopped. */
export function longestPause(samples: Sample[], radius = 26, least = 450): { point: Vec; ms: number } | null {
  let best: { point: Vec; ms: number } | null = null;
  for (let i = 0; i < samples.length; i++) {
    let j = i;
    while (j + 1 < samples.length && Math.hypot(samples[j + 1].x - samples[i].x, samples[j + 1].y - samples[i].y) <= radius) j++;
    const ms = samples[j].at - samples[i].at;
    if (ms >= least && ms > (best?.ms ?? 0)) best = { point: { x: samples[i].x, y: samples[i].y }, ms };
  }
  return best;
}
