/**
 * The styles the fake build can give the finished site, and which one this browser has. The HTML and the words are the same
 * in all of them, only the stylesheet differs (src/styles/rendered.css and src/styles/built/*.css). `data-style` on <html>
 * says which one is on; no attribute is the first one, "quiet". See docs/built-styles.md.
 *
 * Every new build gets a style the visitor has not seen, until all have been shown. No React in here: the head script in
 * lib/gateHead.ts reads the same key before anything is painted. Falls back to memory when storage throws.
 */
export const STYLE_IDS = ["quiet", "soft", "editorial", "blocks", "night", "blush"] as const;
export type StyleId = (typeof STYLE_IDS)[number];

/** The style of the last finished build. */
export const BUILD_STYLE_KEY = "prerita-build-style";
/** Every style this browser has been given since the last time it had seen them all, with commas. */
export const STYLES_SEEN_KEY = "prerita-build-styles-seen";

const isStyle = (id: unknown): id is StyleId => (STYLE_IDS as readonly unknown[]).includes(id);

const memory: Record<string, string> = {};

function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory[key] ?? null;
  } catch {
    return memory[key] ?? null;
  }
}

function write(key: string, value: string) {
  memory[key] = value;
  try {
    localStorage.setItem(key, value);
  } catch {}
}

/** The style of the last build. Builds from before there were styles are "quiet". */
export function savedStyle(): StyleId {
  const id = read(BUILD_STYLE_KEY);
  return isStyle(id) ? id : "quiet";
}

const seenStyles = (): StyleId[] => (read(STYLES_SEEN_KEY) ?? "").split(",").filter(isStyle);

/** A style for the next build. `builtBefore`: this browser has a finished site, so its style counts as seen. */
export function pickStyle(builtBefore: boolean, random = Math.random): StyleId {
  const seen = new Set<StyleId>(seenStyles());
  if (builtBefore) seen.add(savedStyle());
  const unseen = STYLE_IDS.filter((id) => !seen.has(id));
  const choice = unseen.length > 0 ? unseen : STYLE_IDS.filter((id) => id !== savedStyle());
  return choice[Math.floor(random() * choice.length)];
}

/** Called when a build finishes, so a stopped build changes nothing. */
export function saveStyle(id: StyleId, builtBefore: boolean) {
  const seen = new Set<StyleId>(seenStyles());
  if (builtBefore) seen.add(savedStyle());
  // Everything has been shown: start over from this one.
  const next = seen.size === STYLE_IDS.length ? [id] : [...new Set([...seen, id])];
  write(STYLES_SEEN_KEY, next.join(","));
  write(BUILD_STYLE_KEY, id);
}

/** Puts a style on the page, or takes it off (the build gate has none of its own). */
export function showStyle(id: StyleId | null) {
  const { dataset } = document.documentElement;
  if (id && id !== "quiet") dataset.style = id;
  else delete dataset.style;
}
