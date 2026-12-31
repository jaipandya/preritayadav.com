/** What a typeface looks like at a size, read from the font itself. In CSS pixels. */
export type Ink = { cap: number; x: number; /** How far a round letter goes below the baseline. */ over: number; /** Empty space left of the first letter. */ side: number };

let context: CanvasRenderingContext2D | null = null;

export function inkOf(el: HTMLElement, first: string): Ink | undefined {
  context ??= document.createElement("canvas").getContext("2d");
  if (!context) return undefined;
  const { fontStyle, fontWeight, fontSize, fontFamily, fontStretch } = getComputedStyle(el);
  context.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  // Not in every browser, and then only the width would be off, which is not used.
  if ("fontStretch" in context) context.fontStretch = fontStretch === "125%" ? "expanded" : "normal";
  const of = (text: string) => context!.measureText(text);
  return { cap: of("Y").actualBoundingBoxAscent, x: of("x").actualBoundingBoxAscent, over: of("o").actualBoundingBoxDescent, side: -of(first).actualBoundingBoxLeft };
}

/** Where the text of an element stands: the baseline of its first line, from the top of the window. */
export function baselineOf(el: Element): number {
  // Inside the first word, where that has an element of its own.
  const line = el.firstElementChild?.matches("span") ? el.firstElementChild : el;
  const probe = document.createElement("span");
  probe.style.cssText = "display:inline-block;width:0;height:0";
  line.prepend(probe);
  const { bottom } = probe.getBoundingClientRect();
  probe.remove();
  return bottom;
}

export const GRID = 8;

/** Samples, and labels that belong to a point in the chart, stand where they have to. */
const FREE = ".n-stage, .n-sample, .n-axis, .n-asked, .n-together, .n-found";

/** The blocks that hold text, the outer one when they are nested. */
export function textBlocks(root: HTMLElement) {
  const blocks = new Set<HTMLElement>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    let el = walker.currentNode.parentElement!;
    if (!walker.currentNode.nodeValue!.trim() || el.closest(FREE) || !el.checkVisibility()) continue;
    while (getComputedStyle(el).display === "inline") el = el.parentElement!;
    blocks.add(el);
  }
  return [...blocks].filter((el) => ![...blocks].some((other) => other !== el && other.contains(el)));
}

/**
 * Moves every block of text by a few pixels, so it stands on a line of the grid. Heights and margins are multiples of 8
 * already (src/styles/note.css); where a letter stands inside its line is up to the font.
 */
export function standOnGrid(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLElement>("[data-on-grid]")) el.style.top = "";
  const blocks = textBlocks(root);
  const { top } = root.getBoundingClientRect();
  const moves = blocks.map((el) => {
    const past = (((baselineOf(el) - top) % GRID) + GRID) % GRID;
    return past > GRID / 2 ? GRID - past : -past;
  });
  blocks.forEach((el, i) => {
    el.dataset.onGrid = "";
    el.style.top = `${moves[i].toFixed(2)}px`;
  });
}
