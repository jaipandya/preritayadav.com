import { isBuilt } from "./buildFlag";
import { ABOUT, LOST_LINES, answered, buildLines, openingLines, starting } from "./buildLog";
import { getSnapshot, openBuild, startBuild } from "./buildSession";
import { readVisitor } from "./buildVisitor";
import { pickStyle } from "./builtStyles";
import { pageId, pickMistake } from "./builtSite/routes";
import { commitOverridesFromCanvases } from "./contentOverrides";
import { renderedPath } from "./renderedPath";

/** Starts a build, or brings the running one back. Used by the Build button and by the gate on /rendered. */
export function runBuild(from: HTMLElement | null) {
  if (getSnapshot().phase !== "idle") {
    openBuild(from);
    return;
  }
  const edits = commitOverridesFromCanvases();
  // The gate stands on the finished page, the button on the sketch: both mean the same page.
  const path = window.location.pathname.replace(/^\/rendered/, "").replace(/\/$/, "") || "/";
  const page = pageId(renderedPath(path));
  // A new look every time, and one mistake in it.
  const style = pickStyle(isBuilt());
  const own = { random: Math.random, visitor: readVisitor(path, edits, isBuilt()) };
  void startBuild(
    {
      path,
      page,
      style,
      mistake: pickMistake(style, page),
      opening: openingLines(page, edits, own),
      rest: ({ plan, context }) => buildLines(plan!, context!, edits, own),
      about: ABOUT,
      lost: LOST_LINES,
      starting,
      answered,
    },
    from
  );
}
