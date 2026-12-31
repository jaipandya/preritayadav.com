import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BuildSnapshot } from "@/lib/buildSession";
import { previewState, showPreview, type PreviewState } from "@/lib/buildPreview";
import { editedSections } from "@/lib/builtSite/edited";
import { SHELL_ID, SHELL_STYLE_ID } from "@/lib/gateHead";
import { renderedPath } from "@/lib/renderedPath";

/** The window the page thinks it is in: the visitor's own on a phone, a laptop otherwise. */
const LAPTOP = 1280;

/** The style element that says where the fonts are stays on for the plain words. */
const hasFonts = (sheet: CSSStyleSheet) => [...sheet.cssRules].some((rule) => rule.cssText.startsWith("@font-face"));

/**
 * The page the visitor is on, coming together while the log runs. The shell of the page (src/layouts/Rendered.astro) is
 * fetched and put in an empty frame without its scripts, since the site does not allow its pages inside a frame
 * (public/_headers). lib/buildPreview.ts fills it with what has come back from the API, with the visitor's own words.
 * Only to look at, so it is hidden from the keyboard and screen readers.
 */
export function BuildPreview({ snap }: { snap: BuildSnapshot }) {
  const { path, run } = snap;
  const page = renderedPath(path);
  const paneRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState<string>();
  /** The sections with the visitor's words. `null` until it is known whether there are any. */
  const [edited, setEdited] = useState<Record<string, string> | undefined | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pane, setPane] = useState({ width: 0, height: 0 });
  const state = previewState(snap);
  const before = useRef<PreviewState | undefined>(undefined);
  const style = run?.style;

  useEffect(() => {
    let gone = false;
    fetch(page)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .then((text) => {
        const doc = new DOMParser().parseFromString(text, "text/html");
        doc.querySelectorAll("script, noscript, link[rel=modulepreload], .r-gate").forEach((el) => el.remove());
        doc.documentElement.removeAttribute("class");
        if (style && style !== "quiet") doc.documentElement.dataset.style = style;
        for (const id of [SHELL_STYLE_ID, "build-preview"]) {
          const el = doc.createElement("style");
          el.id = id;
          doc.head.append(el);
        }
        if (!gone) setHtml(`<!doctype html>${doc.documentElement.outerHTML}`);
      })
      // No preview, the log goes on.
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [page, style]);

  const pageName = run?.page;
  useEffect(() => {
    let gone = false;
    if (pageName) editedSections(pageName).catch(() => undefined).then((sections) => !gone && setEdited(sections));
    return () => {
      gone = true;
    };
  }, [pageName]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setPane({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // After every line and every answer: a run is filled in place, so the snapshot is what tells something is new.
  const ready = loaded && edited !== null;
  useLayoutEffect(() => {
    const doc = frameRef.current?.contentDocument;
    const shell = doc?.getElementById(SHELL_ID);
    const [theme, held] = [SHELL_STYLE_ID, "build-preview"].map((id) => doc?.getElementById(id));
    if (!ready || !doc || !shell || !theme || !held || !run) return;
    const next = previewState(snap);
    const css = next.stage === "page" ? run.css ?? "" : "";
    if (theme.textContent !== css) theme.textContent = css;
    if (held.textContent !== next.css) held.textContent = next.css;
    const bare = next.stage !== "page";
    for (const sheet of doc.styleSheets) if (sheet.ownerNode !== held) sheet.disabled = bare && !hasFonts(sheet);
    doc.querySelectorAll<HTMLElement>("astro-island, .r-skip, .r-bar-wrap").forEach((el) => (el.hidden = bare));
    showPreview(shell, next, before.current, run, edited);
    before.current = next;
  }, [ready, snap, run, edited]);

  // Follow the agent down the page, and end at the top of it.
  const { look, stage } = state;
  const arrived = state.shown.length;
  useEffect(() => {
    const view = frameRef.current?.contentWindow;
    if (!ready || !look || !view) return;
    const target = look === "body" ? null : view.document.querySelector(look);
    const top = target ? target.getBoundingClientRect().top + view.scrollY - 60 : 0;
    if (look !== "body" && !target) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    view.scrollTo({ top: Math.max(0, top), behavior: calm ? "instant" : "smooth" });
  }, [ready, look, stage, arrived]);

  const width = window.innerWidth < 720 ? window.innerWidth : LAPTOP;
  const scale = pane.width / width;

  return (
    <div className="build-preview" data-stopped={snap.phase === "stopping" || snap.phase === "stopped" ? "" : undefined} aria-hidden="true" inert>
      <p className="build-preview-path">{page}</p>
      <div ref={paneRef} className="build-preview-pane">
        {html && scale > 0 && (
          <iframe
            ref={frameRef}
            tabIndex={-1}
            // No scripts inside, whatever is in it. Same origin, so this component can reach the page.
            sandbox="allow-same-origin"
            srcDoc={html}
            onLoad={() => setLoaded(true)}
            style={{ width, height: pane.height / scale, transform: `scale(${scale})`, opacity: ready ? 1 : 0 }}
          />
        )}
      </div>
    </div>
  );
}
