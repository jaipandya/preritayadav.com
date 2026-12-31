import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { loadPage } from "@/components/rendered/pages/load";
import { hasOverrides } from "../contentOverrides";
import { splitPage } from "./html";
import { pagePath } from "./routes";

/**
 * The sections of a page with the visitor's own words in them, made here in the browser so nothing they typed leaves it.
 * Undefined when they changed nothing: then the answers are right as they are. A section they removed is not in it.
 */
export async function editedSections(page: string): Promise<Record<string, string> | undefined> {
  if (!hasOverrides()) return undefined;
  const element = await loadPage(pagePath(page));
  const holder = document.createElement("div");
  const root = createRoot(holder);
  flushSync(() => root.render(element));
  try {
    return splitPage(holder.innerHTML).parts;
  } finally {
    root.unmount();
  }
}
