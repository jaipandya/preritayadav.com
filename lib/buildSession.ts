import { useSyncExternalStore } from "react";
import { markBuilt } from "@/lib/buildFlag";
import { finishedPages, get, newRun, type Run } from "@/lib/builtSite/run";
import { saveLastRun, saveSite, type LineRecord } from "@/lib/builtSite/store";
import type { Mistake } from "@/lib/builtSite/routes";
import type { StyleId } from "@/lib/builtStyles";

/**
 * The fake build, kept outside React so it keeps running while the modal is hidden and while the visitor
 * moves between pages of the sketch. Both Build buttons (floating on desktop, inline on phones) and the modal
 * read it with `useBuildSession`. The log lines live in `lib/buildLog.ts` and are passed in. A line that asks the API for
 * something (`gets`) lasts until the answer is there, so a slow connection makes a slow build.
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
  /** Milliseconds until the next line, or longer when an answer is still on its way. */
  takes: number;
  /** What it asks the API for: addresses under the run (lib/builtSite/routes.ts). */
  gets?: string[];
  /** Lines of the file, typed out while it is written. */
  code?: string[];
  /** Lines of that file, counted up while it is written. */
  length?: number;
  /** What it costs an agent to do this, counted up in the header. */
  tokens?: number;
  /** What this line changes in the preview (lib/buildPreview.ts): a step of the whole page, or a part of it (a selector). */
  step?: "words" | "layout" | "typeface" | "colours" | "theme" | "mistake";
  shows?: string;
};

export type BuildSnapshot = {
  phase: BuildPhase;
  /** Whether the modal is showing. A running build can be hidden and keeps going. */
  open: boolean;
  lines: BuildLine[];
  progress: number;
  /** The sketch page the build was started from. */
  path: string;
  /** What has come back so far. It grows while the build runs, and every new line tells about it. */
  run?: Run;
  /** When the build started, and when its last line did (`performance.now()`). */
  startedAt: number;
  lineAt: number;
};

const IDLE: BuildSnapshot = { phase: "idle", open: false, lines: [], progress: 0, path: "/", run: undefined, startedAt: 0, lineAt: 0 };

let snapshot: BuildSnapshot = IDLE;
/** Ends what is playing: its timers, and the requests that are still out. */
let playing: AbortController | null = null;
let trigger: HTMLElement | null = null;
const listeners = new Set<() => void>();

function update(patch: Partial<BuildSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

function halt() {
  playing?.abort();
  playing = null;
}

const until = (time: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, Math.max(0, time - performance.now()));
    signal.addEventListener("abort", stop, { once: true });
  });

/** Replaces the last line, when its answer had something to add. */
const amend = (patch: Partial<BuildLine>) => update({ lines: [...snapshot.lines.slice(0, -1), { ...snapshot.lines.at(-1)!, ...patch }] });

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

type Build = {
  /** The sketch page, and the page of the site it becomes, as the API calls it. */
  path: string;
  page: string;
  style: StyleId;
  mistake: Mistake;
  opening: BuildLine[];
  /** The rest, written once the opening has been answered. */
  rest: (run: Run) => BuildLine[];
  /** How long all of it takes, more or less. */
  about: number;
  /** Shown when an answer never came. */
  lost: BuildLine[];
  /** The line with what is known when it starts. */
  starting: (line: BuildLine, run: Run) => BuildLine;
  /** What a finished answer adds to its line. */
  answered: (line: BuildLine, run: Run) => Partial<BuildLine>;
};

export async function startBuild(build: Build, from: HTMLElement | null) {
  halt();
  trigger = from;
  const control = new AbortController();
  playing = control;
  const { signal } = control;
  const run = newRun(build.style, build.mistake, build.page, signal);
  update({ phase: "running", open: true, lines: [], progress: 0, path: build.path, run, startedAt: run.startedAt, lineAt: run.startedAt });

  let finished = 0;
  const record: LineRecord[] = [];
  let total = build.about;
  // A line starts when the one before it should have ended. Timers are slow in a tab that is not looked at, and this catches up.
  let due = performance.now();
  const play = async (lines: BuildLine[]) => {
    for (const planned of lines) {
      const line = build.starting(planned, run);
      record.push({ at: Math.round(performance.now() - run.startedAt), kind: line.kind });
      update({ lines: [...snapshot.lines, line], progress: Math.min(99, (finished / total) * 100), lineAt: Math.max(due, performance.now() - 50) });
      due += line.takes;
      if (line.gets) {
        const answers = await Promise.all(line.gets.map((path) => get(run, path)));
        signal.throwIfAborted();
        const usage = answers.reduce((sum, { usage }) => sum + (usage ? usage.input_tokens + usage.output_tokens : 0), 0);
        amend({ ...(usage > 0 ? { tokens: usage } : {}), ...build.answered(line, run) });
        // Late: the rest of the build moves with it. A line with code still needs its time to be typed out.
        due = Math.max(due, performance.now() + (snapshot.lines.at(-1)?.code ? line.takes * 0.8 : 0));
      }
      if (due > performance.now()) await until(due, signal);
      finished += line.takes;
    }
  };

  try {
    await play(build.opening);
    const rest = build.rest(run);
    total = finished + rest.reduce((sum, line) => sum + line.takes, 0);
    await play(rest.slice(0, -1));
    const pages = finishedPages(run);
    const plan = run.plan!;
    saveSite({ run: run.id, revision: plan.revision, style: run.style, name: plan.name }, run.css!, pages);
    saveLastRun(run, performance.now() - run.startedAt, record);
    markBuilt(run.style);
    playing = null;
    update({ phase: "done", lines: [...snapshot.lines, rest.at(-1)!], progress: 100, lineAt: performance.now() });
  } catch (error) {
    // Stopped, or another build has started.
    if (signal.aborted) return;
    console.warn("The build stopped:", error);
    void end(build.lost);
  }
}

/** Plays the last lines of a build that will not finish. */
async function end(lines: BuildLine[]) {
  halt();
  const control = new AbortController();
  playing = control;
  update({ phase: "stopping" });
  try {
    for (const line of lines) {
      update({ lines: [...snapshot.lines, line], lineAt: performance.now() });
      if (line.takes > 0) await until(performance.now() + line.takes, control.signal);
    }
    update({ phase: "stopped" });
  } catch {
    // Dismissed.
  }
}

/** Ends the running build with `stopLines`. What the browser had before stays as it was. */
export function stopBuild(stopLines: BuildLine[]) {
  if (snapshot.phase === "running") void end(stopLines);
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
  halt();
  update({ ...IDLE });
}
