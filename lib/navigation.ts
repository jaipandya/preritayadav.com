/**
 * Moving between pages. Astro's client router (`ClientRouter` in src/layouts/Base.astro) swaps the page without a
 * full load, so module state survives: the fake build (lib/buildSession.ts) keeps running from page to page.
 * Plain `<a href>` links go through it on their own. Use `navigate` for links that are not anchors (canvas shapes).
 */
import { createContext, useContext, useSyncExternalStore } from "react";
import { navigate as routerNavigate } from "astro:transitions/client";
import { prefetch } from "astro:prefetch";

/** The path a page was built for. Every island sets it (components/ui/Island.tsx). */
export const PathContext = createContext("/");

const withoutSlash = (path: string) => (path.length > 1 ? path.replace(/\/$/, "") : path);

function subscribe(onChange: () => void) {
  document.addEventListener("astro:after-swap", onChange);
  return () => document.removeEventListener("astro:after-swap", onChange);
}

/** Path of the current page. In the built HTML and during hydration it is the path the page was built for. */
export function usePathname(): string {
  const built = useContext(PathContext);
  return useSyncExternalStore(subscribe, () => withoutSlash(location.pathname), () => built);
}

export const navigate = (href: string) => void routerNavigate(href);

/** Load a page ahead of time, for links that are not anchors. */
export const prefetchPage = (href: string) => prefetch(href);
