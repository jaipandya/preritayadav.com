import { useCallback, useEffect, useRef } from "react";
import { dismissBuild, takeTrigger, useBuildSession } from "@/lib/buildSession";
import { commitOverridesFromCanvases } from "@/lib/contentOverrides";
import { navigate, usePathname } from "@/lib/navigation";
import { buildGate } from "@/lib/renderedChrome";
import { renderedPath } from "@/lib/renderedPath";
import { BuildWindow } from "./BuildWindow";

/**
 * Mounted once per page (in BrowserChrome, and in the gate on /rendered), because the desktop and phone Build buttons both exist in the DOM.
 * Shows the modal while the session is open and keeps the page's side effects (body class, focus, announcements).
 */
export function BuildOverlayHost() {
  const pathname = usePathname();
  const snap = useBuildSession();
  const wasOpen = useRef(false);
  const onRendered = pathname === "/rendered" || pathname.startsWith("/rendered/");

  // Hides toolbars and the Build button while the modal is up, and gives them back when it is hidden.
  useEffect(() => {
    if (!snap.open) return;
    document.body.classList.add("is-building");
    return () => document.body.classList.remove("is-building");
  }, [snap.open]);

  // Back to the button that opened the modal, once it is visible again.
  useEffect(() => {
    if (wasOpen.current && !snap.open) {
      const el = takeTrigger();
      if (el) requestAnimationFrame(() => el.focus({ preventScroll: true }));
    }
    wasOpen.current = snap.open;
  }, [snap.open]);

  const visit = useCallback(() => {
    // Canvas saves are debounced, so collect again now that the build has run for a few seconds.
    commitOverridesFromCanvases();
    // End the session first, or the modal would be waiting open when the visitor comes back to the sketch.
    dismissBuild();
    // Already on /rendered (the gate): the flag is set, so ending the session reveals the page in place.
    if (onRendered) return;
    navigate(renderedPath(pathname));
  }, [pathname, onRendered]);

  // A build that ends while the modal is hidden is announced, since nothing else on screen is read out.
  const announcement = snap.open
    ? ""
    : snap.phase === "done"
    ? onRendered
      ? `Build ready. Use the ${buildGate.ready.open} button to view it.`
      : "Build ready. Use the Build button to view it."
    : snap.phase === "stopped"
    ? "Build stopped."
    : "";

  return (
    <>
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
      {snap.open && <BuildWindow snap={snap} onVisit={visit} />}
    </>
  );
}
