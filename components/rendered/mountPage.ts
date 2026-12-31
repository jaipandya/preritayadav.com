import { hydrateRoot, type Root } from "react-dom/client";
import { subscribeBuildFlag } from "@/lib/buildFlag";
import { subscribe } from "@/lib/buildSession";
import { fetchPage, readSite } from "@/lib/builtSite/store";
import { savedStyle } from "@/lib/builtStyles";
import { SHELL_ID, SHELL_STYLE_ID } from "@/lib/gateHead";
import { gateIsUp } from "@/lib/gateState";
import { lostPage } from "@/lib/renderedChrome";
import { loadPage } from "./pages/load";

/**
 * Brings a built page to life. The head script has filled the shell with the HTML this browser has kept (lib/gateHead.ts),
 * and React takes over from there, with the visitor's edits (lib/useContentOverrides.ts). Without a copy the page is asked for first.
 */
let root: Root | null = null;
let mounted: HTMLElement | null = null;
/** The run the page on screen came from. */
let run: string | undefined;

function put(css: string, html: string, shell: HTMLElement) {
  let style = document.getElementById(SHELL_STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = SHELL_STYLE_ID;
    document.head.append(style);
  }
  style.textContent = css;
  shell.innerHTML = html;
}

/** Says so instead of leaving the page empty. Not kept, so the next visit tries again. */
function sayLost(shell: HTMLElement, path: string) {
  const line = document.createElement("p");
  line.className = "r-noscript";
  const link = document.createElement("a");
  link.href = path.replace(/^\/rendered/, "") || "/";
  link.textContent = lostPage.link;
  line.append(`${lostPage.text} `, link);
  shell.replaceChildren(line);
}

function leave() {
  root?.unmount();
  root = null;
  mounted = null;
}

async function show() {
  const shell = document.getElementById(SHELL_ID);
  if (shell === mounted) return;
  // The page before this one went with its document.
  leave();
  if (!shell) return;
  if (gateIsUp()) {
    // The head script fills the shell of a browser that has a site, also while the next one is being built. That one is new.
    shell.replaceChildren();
    document.documentElement.classList.remove("site-pending");
    return;
  }
  mounted = shell;
  run = readSite()?.run;
  const path = location.pathname.replace(/(.)\/$/, "$1");
  try {
    if (!window.fillShell?.(document, path)) {
      const { css, html } = await fetchPage(path, savedStyle(), shell.dataset.revision ?? "");
      if (mounted !== shell) return;
      put(css, html, shell);
      run = readSite()?.run;
    }
    const page = await loadPage(path);
    if (mounted !== shell) return;
    root = hydrateRoot(shell, page);
  } catch (error) {
    console.warn("The page did not load:", error);
    if (mounted === shell && !shell.firstChild) sayLost(shell, path);
  } finally {
    if (mounted === shell) document.documentElement.classList.remove("site-pending");
  }
}

/** The last build was cleared, or there is a new one, here or in another tab: this page is not the one to show any more. */
function sync() {
  if (mounted && (gateIsUp() || readSite()?.run !== run)) {
    const shell = mounted;
    leave();
    shell.replaceChildren();
  }
  // After the gate, which hears of it at the same time: it takes itself off, fills the shell and moves the focus there.
  queueMicrotask(() => void show());
}

void show();
document.addEventListener("astro:after-swap", () => void show());
subscribeBuildFlag(sync);
subscribe(sync);
