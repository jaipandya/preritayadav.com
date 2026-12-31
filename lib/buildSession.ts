import { useSyncExternalStore } from "react";
import { markBuilt } from "@/lib/buildFlag";
import type { StyleId } from "@/lib/builtStyles";

/**
 * The fake build, kept outside React so it keeps running while the modal is hidden and while the visitor
 * moves between pages of the sketch. Both Build buttons (floating on desktop, inline on phones) and the modal
 * read it with `useBuildSession`. The log lines live in `lib/buildLog.ts` and are passed in.
 */

export type BuildPhase = "idle" | "running" | "stopping" | "stopped" | "done";
/** The work an agent does: these lines show a file or command, and a note once it is finished. */
export type BuildTool = "read" | "set" | "turn" | "write" | "edit" | "run";

export type BuildLine = {
  kind: BuildTool | "prompt" | "say" | "done" | "stopped";
  text: string;
  note?: string;
  /** The command found something wrong. */
  failed?: boolean;
  /** Milliseconds until the next line. */
  takes: number;
  /** Lines of the file, typed out while it is written. */
  code?: string[];
  /** Lines of that file, counted up while it is written. */
  length?: number;
  /** What it costs an agent to do this, counted up in the header. */
  tokens?: number;
  /** What this line changes in the preview (lib/buildPreview.ts): a step of the whole page, or a part of it (a selector). */
  step?: "words" | "layout" | "typeface" | "colours" | "menu" | "mistake" | "fixed" | "rest";
  shows?: string;
};

export type BuildSnapshot = {
  phase: BuildPhase;
  /** Whether the modal is showing. A running build can be hidden and keeps going. */
  open: boolean;
  lines: BuildLine[];
  progress: number;
  /** What the preview shows: the sketch page the build was started from, and the style it ends in. */
  path: string;
  style: StyleId;
  /** Every part of that page the build will turn to. */
  parts: string[];
  /** The style has the weak colour the agent will find and fix. */
  flawed: boolean;
  /** When the build started, and when its last line did (`performance.now()`). */
  startedAt: number;
  lineAt: number;
};

const IDLE: BuildSnapshot = { phase: "idle", open: false, lines: [], progress: 0, path: "/", style: "quiet", parts: [], flawed: false, startedAt: 0, lineAt: 0 };

let snapshot: BuildSnapshot = IDLE;
let timers: ReturnType<typeof setTimeout>[] = [];
let trigger: HTMLElement | null = null;
const listeners = new Set<() => void>();

function update(patch: Partial<BuildSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

/** Runs `source` line by line, each once the one before it is finished. */
function schedule(source: BuildLine[], onLine: (index: number, line: BuildLine) => void) {
  let at = 0;
  source.forEach((line, i) => {
    timers.push(setTimeout(() => onLine(i, line), at));
    at += line.takes;
  });
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getSnapshot = () => snapshot;
export const getServerSnapshot = () => IDLE;

export function useBuildSession(): BuildSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The Build button that opened the modal, so focus can go back to it when the modal is hidden. */
export function takeTrigger(): HTMLElement | null {
  const el = trigger;
  trigger = null;
  return el && el.isConnected ? el : null;
}

/** `path` is the sketch page it was started from, `style` is what the site gets once the build is finished. */
export function startBuild(source: BuildLine[], from: HTMLElement | null, path: string, style: StyleId) {
  clearTimers();
  trigger = from;
  const now = performance.now();
  update({ phase: "running", open: true, lines: [], progress: 0, path, style, parts: source.flatMap((line) => line.shows ?? []), flawed: source.some((line) => line.step === "mistake"), startedAt: now, lineAt: now });
  const total = source.reduce((sum, line) => sum + line.takes, 0);
  let finished = 0;
  schedule(source, (i, line) => {
    update({ lines: [...snapshot.lines, line], progress: (finished / total) * 100, lineAt: performance.now() });
    finished += line.takes;
    if (i === source.length - 1) {
      markBuilt(style);
      update({ phase: "done" });
    }
  });
}

/** Cancels the queued build lines and plays `stopLines`, then ends in "stopped". */
export function stopBuild(stopLines: BuildLine[]) {
  if (snapshot.phase !== "running") return;
  clearTimers();
  update({ phase: "stopping" });
  schedule(stopLines, (i, line) => {
    update({ lines: [...snapshot.lines, line], lineAt: performance.now() });
    if (i === stopLines.length - 1) update({ phase: "stopped" });
  });
}

/** Shows the modal again without touching the build. */
export function openBuild(from: HTMLElement | null) {
  if (snapshot.phase === "idle") return;
  trigger = from;
  update({ open: true });
}

/** Hides the modal. A running or stopping build carries on in the background. */
export function hideBuild() {
  update({ open: false });
}

/** Ends the session (stopped or finished builds) and returns to idle. */
export function dismissBuild() {
  clearTimers();
  update({ ...IDLE });
}
