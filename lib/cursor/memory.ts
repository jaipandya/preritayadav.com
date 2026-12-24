/** What she remembers about this browser between visits. Stays in the browser. */
import type { Random } from "./motion";

// Not under `prerita-wip-`: those keys are saved canvases.
export const MEMORY_KEY = "prerita-cursor";
export const HIDDEN_KEY = "prerita-cursor-hidden";
/** After this long without her or the visitor doing anything, coming back is a new visit. */
export const VISIT_GAP_MS = 30 * 60_000;

type Score = { you: number; her: number; draw: number };

export type Memory = {
  visits: number;
  lastAt: number;
  /** The visit in which the last scene was shown. One scene a visit. */
  sceneVisit: number;
  /** Ids of everything seen, oldest first. Seen again means moved to the end. */
  seen: string[];
  /** The visitor finished a user test. `paused`: she saw them hesitate. */
  test?: { visit: number; paused: boolean };
  /** The visitor moved something in an earlier visit. */
  movedVisit?: number;
  /** Tic tac toe, and dots and boxes: who won how often. */
  letters: Score;
  dots: Score;
};

const EMPTY: Memory = { visits: 0, lastAt: 0, sceneVisit: 0, seen: [], letters: { you: 0, her: 0, draw: 0 }, dots: { you: 0, her: 0, draw: 0 } };
let fallback: Memory = EMPTY;

const count = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : 0);

const score = (s?: Partial<Score> | null): Score => ({ you: count(s?.you), her: count(s?.her), draw: count(s?.draw) });

/** Anything unreadable counts as never having been here. */
export function parseMemory(raw: string | null): Memory {
  try {
    const m = JSON.parse(raw ?? "null") as Partial<Memory> | null;
    if (!m || typeof m !== "object") return { ...EMPTY };
    return {
      visits: count(m.visits),
      lastAt: count(m.lastAt),
      sceneVisit: count(m.sceneVisit),
      seen: Array.isArray(m.seen) ? m.seen.filter((id) => typeof id === "string") : [],
      // Called `games` when there was only one.
      letters: score(m.letters ?? (m as { games?: Partial<Score> }).games),
      dots: score(m.dots),
      ...(m.test && typeof m.test === "object" ? { test: { visit: count(m.test.visit), paused: m.test.paused === true } } : {}),
      ...(m.movedVisit ? { movedVisit: count(m.movedVisit) } : {}),
    };
  } catch {
    return { ...EMPTY };
  }
}

export function readMemory(): Memory {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    return raw === null ? { ...EMPTY } : parseMemory(raw);
  } catch {
    return fallback;
  }
}

/** Reads first, so two open tabs do not undo each other. */
export function remember(change: (memory: Memory) => Partial<Memory>): Memory {
  const before = readMemory();
  const next = { ...before, ...change(before) };
  fallback = next;
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: she remembers until the page is closed.
  }
  return next;
}

export function forget() {
  fallback = { ...EMPTY };
  try {
    localStorage.removeItem(MEMORY_KEY);
  } catch {}
}

/** The visitor is here. A new visit begins if they were gone for a while. */
export const arriveAt = (now: number) =>
  remember((m) => ({ lastAt: now, visits: m.visits === 0 || now - m.lastAt > VISIT_GAP_MS || now < m.lastAt ? m.visits + 1 : m.visits }));

export const see = (id: string) => remember((m) => ({ seen: [...m.seen.filter((s) => s !== id), id] }));

export function isHidden() {
  try {
    return localStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function setHidden(hidden: boolean) {
  try {
    if (hidden) localStorage.setItem(HIDDEN_KEY, "1");
    else localStorage.removeItem(HIDDEN_KEY);
  } catch {}
}

/** In order: the first one not seen yet, then the one seen longest ago. */
export function nextInOrder(ids: string[], seen: string[]): string | undefined {
  return ids.find((id) => !seen.includes(id)) ?? [...ids].sort((a, b) => seen.indexOf(a) - seen.indexOf(b))[0];
}

/** By chance among those not seen yet. When all are seen, among the half seen longest ago. */
export function nextByChance(ids: string[], seen: string[], random: Random): string | undefined {
  const fresh = ids.filter((id) => !seen.includes(id));
  const pool = fresh.length ? fresh : [...ids].sort((a, b) => seen.indexOf(a) - seen.indexOf(b)).slice(0, Math.ceil(ids.length / 2));
  return pool[Math.floor(random() * pool.length)];
}
