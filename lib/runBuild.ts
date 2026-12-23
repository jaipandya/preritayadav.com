import { buildLines } from "./buildLog";
import { getSnapshot, openBuild, startBuild } from "./buildSession";
import { commitOverridesFromCanvases } from "./contentOverrides";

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
  startBuild(buildLines(path, edits, caseStudy), from);
}
