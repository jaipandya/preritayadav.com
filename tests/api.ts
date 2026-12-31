import { mock } from "bun:test";
import type { StyleId } from "../lib/builtStyles";
import type { BuildLine } from "../lib/buildSession";
import type { Run as Own } from "../lib/buildLog";
import type { Run } from "../lib/builtSite/run";

/** Plays builds against the real files of the API, without a browser or a server. */

// Only exist inside Astro.
mock.module("astro:transitions/client", () => ({ navigate() {} }));
mock.module("astro:prefetch", () => ({ prefetch() {} }));

export const { builtFiles, PAGES, sheets } = await import("../lib/builtSite/files");
export const { files, revision } = await builtFiles();
const { RUNS, STORE, storeFile } = await import("../lib/builtSite/routes");
const { get, newRun } = await import("../lib/builtSite/run");
const { answered, buildLines, openingLines, starting } = await import("../lib/buildLog");

/** What the address answers. */
export const answer = (address: string) => {
  const file = storeFile(address);
  return file === undefined ? undefined : files.get(file.slice(STORE.length + 1));
};

/** One whole build: its lines as they are read in the end, and what came back. */
export async function play(page: string, style: StyleId, mistake: "contrast" | "slip" = "contrast", edits = 0, own: Own = {}) {
  const run: Run = newRun(style, mistake, page, new AbortController().signal);
  const fetched = globalThis.fetch;
  globalThis.fetch = (async (address: string) => {
    const body = answer(address);
    return new Response(body ?? "", { status: body === undefined ? 404 : 200 });
  }) as unknown as typeof fetch;
  const ask = async (lines: BuildLine[]) => {
    const played: BuildLine[] = [];
    for (const planned of lines) {
      const line = starting(planned, run);
      for (const path of line.gets ?? []) await get(run, path);
      played.push(line.gets ? { ...line, ...answered(line, run) } : line);
    }
    return played;
  };
  try {
    const opening = await ask(openingLines(page, edits, own));
    const rest = await ask(buildLines(run.plan!, run.context!, edits, own));
    return { run, lines: [...opening, ...rest] };
  } finally {
    globalThis.fetch = fetched;
  }
}
export { RUNS };
