import { BUILD_LINES, CACHED_LINES } from "./buildLog";
import { getSnapshot, openBuild, startBuild, wasBuiltBefore } from "./buildSession";
import { commitOverridesFromCanvases } from "./contentOverrides";

/** Starts a build, or brings the running one back. Used by the Build button and by the gate on /rendered. */
export function runBuild(from: HTMLElement | null) {
  if (getSnapshot().phase !== "idle") {
    openBuild(from);
    return;
  }
  commitOverridesFromCanvases();
  const cached = wasBuiltBefore();
  startBuild(cached ? CACHED_LINES : BUILD_LINES, cached, from);
}
