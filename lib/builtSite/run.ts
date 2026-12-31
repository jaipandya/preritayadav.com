import type { StyleId } from "../builtStyles";
import type { CheckResponse, ContextResponse, LayoutResponse, PageResponse, PatchResponse, PlanResponse, SectionResponse } from "./api";
import { joinPage } from "./html";
import { applyPatch, type Patch } from "./patch";
import { RUNS, newRunId, type Mistake } from "./routes";

export type RequestRecord = { path: string; at: number; took: number; bytes: number };

/** One build: what it asked for, and what has come back so far. The finished site is put together from this. */
export type Run = {
  id: string;
  style: StyleId;
  /** The page it was started from, as the API calls it (`pageId`). */
  page: string;
  context?: ContextResponse;
  plan?: PlanResponse;
  /** The stylesheet as it is now: with the mistake until the patch is in. */
  css?: string;
  /** What the last check found. */
  check?: CheckResponse;
  /** The last change to it. */
  patch?: Patch;
  layout?: string;
  sections: Record<string, string>;
  pages: Record<string, string>;
  /** Milliseconds since the start. The note at /api shows them. */
  requests: RequestRecord[];
  startedAt: number;
  signal: AbortSignal;
};

export function newRun(style: StyleId, mistake: Mistake, page: string, signal: AbortSignal): Run {
  return { id: newRunId({ style, mistake }), style, page, sections: {}, pages: {}, requests: [], startedAt: performance.now(), signal };
}

const RETRY_AFTER = 700;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask(run: Run, path: string): Promise<string> {
  const response = await fetch(`${RUNS}/${run.id}/${path}`, { signal: run.signal });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.text();
}

/** Asks for one thing, and keeps the answer in the run. A lost connection gets a second chance. */
export async function get(run: Run, path: string): Promise<{ usage?: { input_tokens: number; output_tokens: number } }> {
  const at = performance.now();
  const text = await ask(run, path).catch(async (error) => {
    if (run.signal.aborted) throw error;
    await pause(RETRY_AFTER);
    return ask(run, path);
  });
  run.requests.push({ path, at: Math.round(at - run.startedAt), took: Math.round(performance.now() - at), bytes: text.length });

  if (path.startsWith("artifacts/styles/")) {
    run.css = text;
    return {};
  }
  const body = JSON.parse(text);
  if (path === `context/${run.page}`) run.context = body as ContextResponse;
  else if (path === "plan") run.plan = body as PlanResponse;
  else if (path.startsWith("checks/")) run.check = body as CheckResponse;
  else if (path.startsWith("patches/")) {
    run.patch = body as PatchResponse;
    run.css = applyPatch(run.css ?? "", run.patch);
  }
  else if (body.type === "layout") run.layout = (body as LayoutResponse).html;
  else if (body.type === "section") run.sections[(body as SectionResponse).section] = (body as SectionResponse).html;
  else if (body.type === "page") run.pages[(body as PageResponse).page] = (body as PageResponse).html;
  return body;
}

/** Every page of the site, by the name the API has for it. Throws when something never came. */
export function finishedPages(run: Run): Record<string, string> {
  const { layout, sections, context, plan } = run;
  if (!layout || !context || !plan || !run.css) throw new Error("The build is not complete");
  const page = joinPage({ layout, parts: sections }, (name) => {
    throw new Error(`Section ${name} is missing`);
  });
  const pages = { ...run.pages, [run.page]: page };
  for (const id of plan.pages) if (!pages[id]) throw new Error(`Page ${id} is missing`);
  return pages;
}
