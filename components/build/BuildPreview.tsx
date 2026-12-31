import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Root } from "react-dom/client";
import type { BuildSnapshot } from "@/lib/buildSession";
import { previewState, showPreview } from "@/lib/buildPreview";
import { readOverrides } from "@/lib/contentOverrides";
import { renderedPath } from "@/lib/renderedPath";

/** The window the page thinks it is in: the visitor's own on a phone, a laptop otherwise. */
const LAPTOP = 1280;

/** The page with the visitor's words in it. Loaded only when there are any, since the page itself has the defaults. */
async function editedPage(path: string): Promise<ReactNode> {
  const slug = path.match(/^\/rendered\/work\/([^/]+)$/)?.[1];
  if (slug) return import("@/components/rendered/pages/CaseStudyPage").then(({ CaseStudyPage }) => <CaseStudyPage slug={slug} />);
  if (path === "/rendered/work") return import("@/components/rendered/pages/WorkPage").then(({ WorkPage }) => <WorkPage />);
  if (path === "/rendered/about") return import("@/components/rendered/pages/AboutPage").then(({ AboutPage }) => <AboutPage />);
  if (path === "/rendered/contact") return import("@/components/rendered/pages/ContactPage").then(({ ContactPage }) => <ContactPage />);
  return import("@/components/rendered/pages/HomePage").then(({ HomePage }) => <HomePage />);
}

/**
 * The page the visitor is on, coming together while the log runs. It is the real finished page: its HTML is fetched and put
 * into an empty frame without its scripts (the site does not allow its pages inside a frame, see public/_headers), and
 * lib/buildPreview.ts holds back what is not made yet. Only to look at, so it is hidden from the keyboard and screen readers.
 */
export function BuildPreview({ snap }: { snap: BuildSnapshot }) {
  const { path, style } = snap;
  const page = renderedPath(path);
  const paneRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState<string>();
  const [ready, setReady] = useState(false);
  const [pane, setPane] = useState({ width: 0, height: 0 });
  const state = previewState(snap);

  useEffect(() => {
    let gone = false;
    fetch(page)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .then((text) => {
        const doc = new DOMParser().parseFromString(text, "text/html");
        doc.querySelectorAll("script, link[rel=modulepreload], .r-gate").forEach((el) => el.remove());
        doc.documentElement.removeAttribute("class");
        if (style !== "quiet") doc.documentElement.dataset.style = style;
        const held = doc.createElement("style");
        held.id = "build-preview";
        doc.head.append(held);
        if (!gone) setHtml(`<!doctype html>${doc.documentElement.outerHTML}`);
      })
      // No preview, the log goes on.
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [page, style]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setPane({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The visitor's own words replace the defaults.
  const root = useRef<Root | null>(null);
  const loaded = useCallback(async () => {
    const doc = frameRef.current?.contentDocument;
    if (!doc?.querySelector(".rendered-root")) return;
    const host = doc.querySelector("[data-content-gate]")?.parentElement;
    if (host && Object.keys(readOverrides()).length > 0) {
      try {
        const [{ createRoot }, element] = await Promise.all([import("react-dom/client"), editedPage(page)]);
        if (!host.isConnected) return;
        root.current = createRoot(host);
        root.current.render(element);
      } catch {
        // The page with its defaults is still a preview.
      }
    }
    setReady(true);
  }, [page]);
  useEffect(() => () => {
    const old = root.current;
    root.current = null;
    // Not while React is rendering this component away.
    setTimeout(() => old?.unmount());
  }, []);

  const { bare, css, look } = state;
  useLayoutEffect(() => {
    const doc = frameRef.current?.contentDocument;
    const held = doc?.getElementById("build-preview");
    if (!ready || !doc || !held) return;
    showPreview(doc, held, { bare, css });
  }, [ready, bare, css]);

  // Follow the agent down the page, and end at the top of it.
  useEffect(() => {
    const view = frameRef.current?.contentWindow;
    if (!ready || !look || !view) return;
    const target = look === "body" ? null : view.document.querySelector(look);
    const top = target ? target.getBoundingClientRect().top + view.scrollY - 60 : 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    view.scrollTo({ top: Math.max(0, top), behavior: calm ? "instant" : "smooth" });
  }, [ready, look]);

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
            // No scripts inside. Same origin, so this component can reach the page.
            sandbox="allow-same-origin"
            srcDoc={html}
            onLoad={loaded}
            style={{ width, height: pane.height / scale, transform: `scale(${scale})`, opacity: ready ? 1 : 0 }}
          />
        )}
      </div>
    </div>
  );
}
