import { STYLE_LOGS } from "./buildLogStyles";
import type { BuildSnapshot } from "./buildSession";

/**
 * How much of the page the preview beside the build log shows (components/build/BuildPreview.tsx). The finished page is there
 * from the start, and the CSS here holds back what the agent has not come to yet: first the bare words, then the layout, the
 * typeface and the colours, and then the page part by part. It only depends on the log, so a window that was closed and
 * opened again shows the right state.
 */
export type PreviewState = {
  /** Without the stylesheet of the page: plain HTML. */
  bare: boolean;
  /** Extra CSS for the page. */
  css: string;
  /** The part that is being worked on, to scroll to. */
  look?: string;
};

const split = (selectors: string) => selectors.split(",").map((s) => s.trim());
const inPage = (selectors: string[]) => selectors.map((s) => `.r-col ${s}`).join(",");

/** `parts` are the parts of the page this build turns to at some point (`shows` of all its lines). */
export function previewState({ lines, phase, style, parts, flawed }: Pick<BuildSnapshot, "lines" | "phase" | "style" | "parts" | "flawed">): PreviewState {
  const live = phase === "running" || phase === "stopping";
  const finished = live ? lines.slice(0, -1) : lines;
  const current = live ? lines.at(-1) : undefined;
  const steps = new Set(finished.map((line) => line.step));
  const css: string[] = [];

  if (phase === "stopping" || phase === "stopped") return { bare: true, css: "body{display:none}" };
  if (phase === "done") return { bare: false, css: "", look: "body" };
  if (!steps.has("words")) return { bare: true, css: "body{display:none}" };
  if (!steps.has("layout")) {
    return { bare: true, css: `img,svg,.r-item-num,.r-shot,.r-hero-art,.r-skip,.r-float-back,.r-figure-caption,.r-caption{display:none!important}body{margin:32px;font:20px/1.4 "Times New Roman",serif}` };
  }

  if (!steps.has("typeface")) css.push(`*{font-family:"Times New Roman",serif!important;font-stretch:normal!important}`);
  if (!steps.has("colours")) {
    css.push(`html{background:#fff!important}*,*::before,*::after{background-color:transparent!important;background-image:none!important;color:#222!important;border-color:#aaa!important;box-shadow:none!important}`);
    // Pictures are grey boxes until their part of the page gets its turn.
    css.push(`img{filter:grayscale(1) contrast(0) brightness(1.7)!important}`);
  }
  if (!steps.has("menu")) css.push(".r-bar-wrap{opacity:0}");

  // The page itself, part by part.
  css.push(".r-col *{transition:opacity 450ms ease,filter 600ms ease}");
  if (!steps.has("rest")) {
    const begun = new Set(lines.flatMap((line) => (line.shows ? split(line.shows) : [])));
    const waiting = [...new Set([...parts.flatMap(split), ".r-end"])].filter((part) => !begun.has(part));
    css.push(`${inPage(waiting)}{opacity:.16!important;filter:grayscale(1)!important}`);
    if (current?.shows) css.push(`${inPage(split(current.shows))}{outline:3px dashed #d4a853!important;outline-offset:-3px}`);
  }

  // The colour that turns out to be too weak is really on the page until the agent fixes it.
  const { token, from } = STYLE_LOGS[style].contrast;
  if (flawed && !steps.has("fixed")) css.push(`html,.rendered-root{${token}:${from}!important}`);
  // It looks at the place where it can be seen.
  const found = lines.some((line) => line.step === "mistake");

  return { bare: false, css: css.join("\n"), look: current?.shows ?? (found && style === "blocks" ? ".r-end" : found ? "body" : undefined) };
}

/** Puts a state on the page in the frame. `held` is the style element for the extra CSS. */
export function showPreview(doc: Document, held: HTMLElement, { bare, css }: Pick<PreviewState, "bare" | "css">) {
  held.textContent = css;
  for (const sheet of doc.styleSheets) if (sheet.ownerNode !== held) sheet.disabled = bare;
}
