import { createHash } from "node:crypto";
import { transform } from "lightningcss";
import { renderToString } from "react-dom/server";
import { loadPage } from "@/components/rendered/pages/load";
import { STYLE_LOGS } from "@/lib/buildLogStyles";
import { FILE_TOKENS, PAGE_FILES, SOURCES, pageKind } from "@/lib/buildLog";
import type { StyleId } from "@/lib/builtStyles";
import { caseStudyFacts } from "@/lib/caseStudyFacts";
import { headerNote, styleNotes } from "@/lib/noteContent";
import { workItems } from "@/lib/workData";
import blocks from "@/src/styles/built/blocks.css?raw";
import blush from "@/src/styles/built/blush.css?raw";
import editorial from "@/src/styles/built/editorial.css?raw";
import night from "@/src/styles/built/night.css?raw";
import skeleton from "@/src/styles/built/skeleton.css?raw";
import soft from "@/src/styles/built/soft.css?raw";
import quiet from "@/src/styles/rendered.css?raw";
import type { CheckResponse, ContextResponse, LayoutResponse, PageResponse, PatchResponse, PlanResponse, SectionResponse } from "./api";
import { splitPage, toDraft } from "./html";
import { diff } from "./patch";
import { contrast as ratio } from "@/lib/contrast";
import { VARIANTS, folderOf, pagePath, stylesheetOf, type Variant } from "./routes";

/** Every file behind the addresses in ./routes.ts. Only runs while the site is built (and in `bun dev`), never for a visitor. */

const SHEETS: Record<StyleId, string> = {
  quiet,
  soft: skeleton + soft,
  editorial: skeleton + editorial,
  blocks: skeleton + blocks,
  night: skeleton + night,
  blush: skeleton + blush,
};

export const PAGES = ["home", "work", "about", "contact", ...workItems.map((w) => `work/${w.slug}`)];

/** What Vite aims for with "baseline-widely-available". The stylesheets nest their rules, which is newer than that. */
const version = (major: number, minor = 0) => (major << 16) | (minor << 8);
const targets = { chrome: version(111), edge: version(111), firefox: version(114), safari: version(16, 4), ios_saf: version(16, 4) };

const print = (css: string, filename: string) => transform({ filename, code: Buffer.from(css), targets }).code.toString();

function swap(css: string, from: string, to: string) {
  if (!css.includes(from)) throw new Error(`The stylesheet has no "${from}"`);
  return css.replace(from, to);
}

/** The stylesheet as the agent first writes it, with its mistake, and as it should be. */
export function sheets({ style, mistake }: Variant) {
  const right = SHEETS[style];
  const { contrast, slip } = STYLE_LOGS[style];
  const wrong =
    mistake === "slip" && slip
      ? swap(right, slip.right, slip.wrong)
      : swap(right, `${contrast.token}: ${contrast.to};`, `${contrast.token}: ${contrast.from};`);
  return { first: print(wrong, "theme.css"), final: print(right, "theme.css") };
}

const tokens = (text: string) => Math.ceil(text.length / 4);
/** The last key, so an answer looks like any other until someone reads all of it. */
const note = headerNote;

async function make() {
  const files = new Map<string, string>();
  const json = (path: string, body: object) => files.set(`${path}.json`, `${JSON.stringify(body, null, 2)}\n`);

  for (const page of PAGES) {
    const html = renderToString(await loadPage(pagePath(page)));
    const { layout, parts } = splitPage(html);
    const kind = pageKind(page);
    const source = SOURCES[kind];
    json(`context/${page}`, {
      object: "context",
      page,
      source,
      sections: Object.keys(parts),
      facts: caseStudyFacts(page.replace(/^work\//, "")) ?? null,
      words: Object.fromEntries(Object.entries(parts).map(([name, part]) => [name, toDraft(part)])),
      usage: { input_tokens: FILE_TOKENS[source], output_tokens: 0 },
      note,
    } satisfies ContextResponse);
    json(`pages/${page}`, { object: "artifact", type: "page", page, file: PAGE_FILES[kind], html, usage: { input_tokens: 0, output_tokens: FILE_TOKENS[PAGE_FILES[kind]] }, note } satisfies PageResponse);
    json(`pages/${page}/layout`, { object: "artifact", type: "layout", page, html: layout, usage: { input_tokens: 0, output_tokens: tokens(layout) }, note } satisfies LayoutResponse);
    for (const [section, part] of Object.entries(parts)) {
      json(`pages/${page}/sections/${section}`, { object: "artifact", type: "section", page, section, html: part, usage: { input_tokens: 0, output_tokens: tokens(part) }, note } satisfies SectionResponse);
    }
  }

  // A page a visitor has kept from before is only good while this is the same.
  const hash = createHash("sha256");
  for (const page of PAGES) hash.update(files.get(`pages/${page}.json`)!);
  for (const variant of Object.values(VARIANTS)) hash.update(sheets(variant).final);
  const revision = hash.digest("hex").slice(0, 10);

  for (const [letter, variant] of Object.entries(VARIANTS)) {
    const { style, mistake } = variant;
    const folder = folderOf(variant);
    const { first, final } = sheets(variant);
    const { contrast, slip, ...plan } = STYLE_LOGS[style];
    const edit = diff(first, final);
    const wrong = mistake === "slip" ? slip : undefined;
    json(`${folder}/plan`, {
      object: "plan",
      revision,
      style,
      ...plan,
      stylesheet: stylesheetOf(`run_${letter}`),
      pages: PAGES,
      checks: ["astro check", wrong ? wrong.check : "contrast check"],
      usage: { input_tokens: 1200, output_tokens: tokens(JSON.stringify(plan)) },
      note,
    } satisfies PlanResponse);
    files.set(`styles/${style}-${letter}.css`, `${first}\n${styleNotes[style]}`);
    json(`${folder}/checks/1`, {
      object: "check",
      status: "failed",
      summary: wrong ? wrong.found : "1 problem",
      findings: [
        wrong
          ? { rule: wrong.check, message: wrong.say }
          : { rule: "contrast", message: `${contrast.say}: ${contrast.was} to 1, and it needs 4.5. Fixing it.`, token: contrast.token, foreground: contrast.from, background: contrast.on, ratio: ratio(contrast.from, contrast.on), required: 4.5 },
      ],
      usage: { input_tokens: 0, output_tokens: 90 },
      note,
    } satisfies CheckResponse);
    json(`${folder}/patches/1`, { object: "patch", file: plan.css, ...edit, usage: { input_tokens: 0, output_tokens: tokens(edit.new) }, note } satisfies PatchResponse);
    json(`${folder}/checks/2`, { object: "check", status: "passed", summary: "all good", findings: [], usage: { input_tokens: 0, output_tokens: 40 }, note } satisfies CheckResponse);
  }

  return { files, revision };
}

let made: ReturnType<typeof make> | undefined;
/** Once for a whole build. `bun dev` makes them again every time, so an edit shows up. */
export const builtFiles = () => (import.meta.env?.DEV ? make() : (made ??= make()));
