import type { StyleId } from "./builtStyles";
import { readSite } from "./builtSite/store";
import { isSavedCanvas } from "./canvas/snapshot";
import { hiddenItems, readOverrides, WIP_STORAGE_PREFIX } from "./contentOverrides";

/** What the agent notices about this visitor. Read from their own browser when a build starts, and never sent anywhere. */
export type Visitor = {
  /** How many fields they changed. */
  edits: number;
  /** Words they typed, the ones from the page they are on first. */
  words: string[];
  /** Things they erased or deleted. */
  removed: number;
  /** Lines they drew with the pencil. */
  drawings: number;
  /** The style of their last build, and what the agent calls it. */
  last?: { style: StyleId; name: string };
  /** Width of their window. */
  width: number;
};

const LONGEST_QUOTE = 38;

function quote(text: string) {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= LONGEST_QUOTE) return line;
  return `${line.slice(0, LONGEST_QUOTE).replace(/\s+\S*$/, "")}...`;
}

/** The content keys of a sketch page start with this. */
function keysOf(path: string) {
  const slug = path.match(/^\/work\/([^/]+)$/)?.[1];
  if (slug) return `work.${slug}.`;
  return path === "/work" ? "workListing." : path === "/about" ? "about." : path === "/contact" ? "contact." : "landing.";
}

function countDrawings() {
  let count = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(WIP_STORAGE_PREFIX)) continue;
    try {
      const canvas: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (isSavedCanvas(canvas)) count += Object.values(canvas.document.store).filter((r) => r.typeName === "shape" && r.type === "draw").length;
    } catch {
      // Skip corrupt canvases.
    }
  }
  return count;
}

/** Call it after `commitOverridesFromCanvases`, which says how many `edits` there are. */
export function readVisitor(path: string, edits: number, builtBefore: boolean): Visitor {
  const width = window.innerWidth;
  try {
    const overrides = readOverrides();
    const here = keysOf(path);
    const site = readSite();
    const typed = Object.entries(overrides).filter((entry): entry is [string, string] => typeof entry[1] === "string");
    const words = typed
      .filter(([, text]) => text.trim())
      .sort(([a], [b]) => Number(b.startsWith(here)) - Number(a.startsWith(here)))
      .map(([, text]) => quote(text));
    return {
      edits,
      words,
      removed: typed.filter(([, text]) => !text.trim()).length + hiddenItems(overrides).length,
      drawings: countDrawings(),
      last: builtBefore && site?.name ? { style: site.style, name: site.name } : undefined,
      width,
    };
  } catch {
    return { edits, words: [], removed: 0, drawings: 0, width };
  }
}
