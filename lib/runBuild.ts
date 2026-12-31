import { isBuilt } from "./buildFlag";
import { buildLines } from "./buildLog";
import { getSnapshot, openBuild, startBuild } from "./buildSession";
import { readVisitor } from "./buildVisitor";
import { pickStyle, type StyleId } from "./builtStyles";
import { commitOverridesFromCanvases } from "./contentOverrides";

/** The text of each stylesheet, loaded when a build needs it. */
const STYLESHEETS: Record<StyleId, () => Promise<{ default: string }>> = {
  quiet: () => import("../src/styles/rendered.css?raw"),
  soft: () => import("../src/styles/built/soft.css?raw"),
  editorial: () => import("../src/styles/built/editorial.css?raw"),
  blocks: () => import("../src/styles/built/blocks.css?raw"),
  night: () => import("../src/styles/built/night.css?raw"),
  blush: () => import("../src/styles/built/blush.css?raw"),
};

/** Starts a build, or brings the running one back. Used by the Build button and by the gate on /rendered. */
export async function runBuild(from: HTMLElement | null) {
  if (getSnapshot().phase !== "idle") {
    openBuild(from);
    return;
  }
  const edits = commitOverridesFromCanvases();
  // The gate stands on the finished page, the button on the sketch: both mean the same page.
  const path = window.location.pathname.replace(/^\/rendered/, "").replace(/\/$/, "") || "/";
  const slug = path.match(/^\/work\/([^/]+)$/)?.[1];
  // Only case studies need their data, so the other pages do not load it.
  const caseStudy = slug ? await import("./caseStudyFacts").then((m) => m.caseStudyFacts(slug), () => undefined) : undefined;
  // A new look every time, and the agent explains the one it picked. It shows some of the real stylesheet.
  const style = pickStyle(isBuilt());
  const css = await STYLESHEETS[style]().then((m) => m.default, () => undefined);
  if (getSnapshot().phase !== "idle") return;
  startBuild(buildLines(path, edits, caseStudy, style, { random: Math.random, visitor: readVisitor(path, edits, isBuilt()), css }), from, path, style);
}
