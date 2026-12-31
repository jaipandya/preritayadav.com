import { STYLE_IDS, type StyleId } from "../builtStyles";
import { get, newRun, type RequestRecord, type Run } from "./run";
import { pageId, pagePath, stylesheetOf, variantOf } from "./routes";

/**
 * Where the finished site lives: in the browser that built it. The pages at /rendered are empty shells
 * (src/layouts/Rendered.astro), and the script in lib/gateHead.ts fills them from here before anything is painted. The keys are
 * read there too, so change them in both. When storage is full or not allowed, pages are asked for again.
 */
export const SITE_KEY = "prerita-site";
export const SITE_CSS_KEY = "prerita-site-css";
export const SITE_PAGE_PREFIX = "prerita-site-page:";
/** The last build, for the note at /api. */
export const LAST_RUN_KEY = "prerita-last-run";

/** `revision` is the content it was made from. The shell knows the newest one, and an older copy is replaced quietly. */
export type SiteInfo = { run: string; revision: string; style: StyleId; name?: string };
export type LastRun = { id: string; style: StyleId; page: string; took: number; at: string; requests: RequestRecord[]; lines: LineRecord[] };
/** When a line of the log began, and what kind it was. Not its words: those may be the visitor's own. */
export type LineRecord = { at: number; kind: string };

export function readSite(): SiteInfo | undefined {
  try {
    const info = JSON.parse(localStorage.getItem(SITE_KEY) ?? "null") as SiteInfo | null;
    return info?.run ? info : undefined;
  } catch {
    return undefined;
  }
}

function forgetPages() {
  for (const key of Object.keys(localStorage)) if (key.startsWith(SITE_PAGE_PREFIX)) localStorage.removeItem(key);
}

/** Replaces the whole site. Without room for it nothing of it stays, so there is never half a site. */
export function saveSite(info: SiteInfo, css: string, pages: Record<string, string>) {
  try {
    clearSite();
    localStorage.setItem(SITE_CSS_KEY, css);
    for (const [id, html] of Object.entries(pages)) localStorage.setItem(SITE_PAGE_PREFIX + pagePath(id), html);
    localStorage.setItem(SITE_KEY, JSON.stringify(info));
  } catch {
    clearSite();
  }
}

export function clearSite() {
  try {
    localStorage.removeItem(SITE_KEY);
    localStorage.removeItem(SITE_CSS_KEY);
    forgetPages();
  } catch {}
}

export function saveLastRun(run: Run, took: number, lines: LineRecord[]) {
  const record: LastRun = { id: run.id, style: run.style, page: run.page, took: Math.round(took), at: new Date().toISOString(), requests: run.requests, lines };
  try {
    localStorage.setItem(LAST_RUN_KEY, JSON.stringify(record));
  } catch {}
}

const isTime = (n: unknown) => typeof n === "number" && n >= 0 && n < 3_600_000;

/** It can be from an older version of the site, or from someone who had a look around. */
const isRun = (run: LastRun) =>
  typeof run.id === "string" && STYLE_IDS.includes(run.style) && isTime(run.took) && run.took > 0 &&
  Array.isArray(run.requests) && run.requests.length < 500 && run.requests.every((r) => r && typeof r.path === "string" && isTime(r.at) && isTime(r.took) && Number.isFinite(r.bytes)) &&
  Array.isArray(run.lines) && run.lines.length < 500 && run.lines.every((l) => l && isTime(l.at) && typeof l.kind === "string");

export function readLastRun(): LastRun | undefined {
  try {
    const run = JSON.parse(localStorage.getItem(LAST_RUN_KEY) ?? "null") as LastRun | null;
    return run && isRun(run) ? run : undefined;
  } catch {
    return undefined;
  }
}

/**
 * One page and the stylesheet, for a browser that has built the site but has no copy of this page that is still good: it was
 * built before pages were kept, the content is newer, or there was no room. Kept again when that works.
 */
export async function fetchPage(path: string, style: StyleId, revision: string): Promise<{ css: string; html: string }> {
  const page = pageId(path);
  const info = readSite();
  const run = newRun(style, "contrast", page, new AbortController().signal);
  if (info && variantOf(info.run)?.style === style) run.id = info.run;
  await Promise.all([get(run, stylesheetOf(run.id)).then(() => get(run, "patches/1")), get(run, `artifacts/pages/${page}`)]);
  const html = run.pages[page];
  const css = run.css!;
  try {
    if (info?.revision !== revision || info.style !== style) forgetPages();
    localStorage.setItem(SITE_CSS_KEY, css);
    localStorage.setItem(SITE_PAGE_PREFIX + path, html);
    localStorage.setItem(SITE_KEY, JSON.stringify({ ...(info?.style === style ? info : {}), run: run.id, revision, style }));
  } catch {
    clearSite();
  }
  return { css, html };
}
