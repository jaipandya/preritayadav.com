import type { BuildSnapshot } from "./buildSession";
import type { Run } from "./builtSite/run";
import { joinPage, toDraft } from "./builtSite/html";

/**
 * What the preview beside the build log shows (components/build/BuildPreview.tsx). It only has what has come back from the API:
 * first the plain words, then the first choices of the plan on them, then the stylesheet and the page, where every section is
 * a draft until its own answer is there. It only depends on the snapshot, so a window that was closed and opened again shows
 * the right state.
 */
export type PreviewState = {
  stage: "blank" | "draft" | "page";
  /** Extra CSS for the page in the frame. */
  css: string;
  /** The sections that are finished. */
  shown: string[];
  /** What is being worked on, to scroll to. */
  look?: string;
};

/** What a browser makes of HTML without a stylesheet. Written out, because the shell has a reset that stays on with its fonts. */
const PLAIN = `html,body{background:#fff}body{margin:32px;font:20px/1.45 "Times New Roman",serif;color:#000;background:none!important}
h1,h2,h3{font-weight:700;margin:.67em 0}h1{font-size:2em}h2{font-size:1.5em}h3{font-size:1.17em}p,ul,dl{margin:1em 0}ul{list-style:disc;padding-left:40px}dd{margin-left:40px}
a{color:#00e;text-decoration:underline;margin-right:.6em}.r-draft>a{display:block}`;
const FINE = "outline:3px dashed #d4a853!important;outline-offset:-3px";

export function previewState({ lines, phase, run }: Pick<BuildSnapshot, "lines" | "phase" | "run">): PreviewState {
  const live = phase === "running";
  const finished = live ? lines.slice(0, -1) : lines;
  const current = live ? lines.at(-1) : undefined;
  const steps = new Set(finished.map((line) => line.step));

  if (!run?.context || phase === "stopping" || phase === "stopped" || !steps.has("words")) return { stage: "blank", css: "", shown: [] };
  if (!steps.has("theme")) {
    const css = [PLAIN];
    const look = run.plan?.look;
    if (look && steps.has("layout")) css.push(`.r-draft-page{max-width:${look.width}px;margin:64px auto;padding:0 32px}.r-draft{margin-bottom:72px}.r-draft>*{margin:0 0 14px}h1{font-size:72px;line-height:1}h2{font-size:34px}`);
    if (look && steps.has("typeface")) css.push(`body{font-family:var(${look.font}),sans-serif;font-weight:${look.weight}}h1,h2,h3{letter-spacing:-.03em}`);
    if (look && steps.has("colours")) css.push(`html{background:${look.page}!important}body{color:${look.ink}}a{color:inherit;text-decoration:none}`);
    return { stage: "draft", css: css.join("\n"), shown: [], look: "body" };
  }

  const css = [".r-draft{opacity:.34;padding:28px var(--gut,24px)}.r-draft>*+*{margin-top:12px!important}.r-draft>a{display:block}"];
  if (current?.shows) css.push(`${current.shows.split(",").map((s) => `.r-col ${s.trim()}`).join(",")}{${FINE}}`);
  // The weak colour can be seen from the top of a page, or on the red band at its end.
  const mistake = live && lines.some((line) => line.step === "mistake");
  const look = current?.shows ?? (phase === "done" ? "body" : mistake ? (run.style === "blocks" ? ".r-end" : "body") : undefined);
  return { stage: "page", css: css.join("\n"), shown: Object.keys(run.sections), look };
}

/** The HTML of a section, and its words. `edited` has the visitor's own, and lacks the sections they removed. */
function sectionOf(run: Run, name: string, edited: Record<string, string> | undefined) {
  const html = edited ? edited[name] ?? "" : run.sections[name];
  const words = edited ? toDraft(edited[name] ?? "") : run.context!.words[name] ?? "";
  return { html, draft: words ? `<div class="r-draft" data-draft="${name}">${words}</div>` : `<i hidden data-draft="${name}"></i>` };
}

/** Puts a state in the shell of the frame, and changes only what is new since the last time (`before`). */
export function showPreview(shell: Element, state: PreviewState, before: PreviewState | undefined, run: Run, edited?: Record<string, string>) {
  if (state.stage === "blank") return shell.replaceChildren();
  const section = (name: string) => sectionOf(run, name, edited);
  if (state.stage === "draft") {
    if (before?.stage !== "draft") shell.innerHTML = `<div class="r-draft-page">${run.context!.sections.map((name) => section(name).draft).join("")}</div>`;
    return;
  }
  if (before?.stage !== "page") {
    const parts = Object.fromEntries(state.shown.map((name) => [name, section(name).html]));
    shell.innerHTML = joinPage({ layout: run.layout!, parts }, (name) => section(name).draft);
    return;
  }
  for (const name of state.shown) {
    if (before.shown.includes(name)) continue;
    const draft = shell.querySelector(`[data-draft="${name}"]`);
    if (draft) draft.outerHTML = section(name).html;
  }
}
