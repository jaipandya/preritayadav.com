/**
 * Takes the HTML of a finished page apart into named parts, and turns a part into plain text with tags (a draft). It reads
 * HTML that React wrote or a browser serialized, so every tag is closed. Used when the site is built (./files.tsx), and in the
 * browser for a page with the visitor's edits in it (./edited.ts). No DOM in here.
 */

type Element = { tag: string; open: string; attrs: string; start: number; end: number; children: Element[]; inner: [number, number] };

const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;

function parse(html: string): Element {
  const root: Element = { tag: "", open: "", attrs: "", start: 0, end: html.length, children: [], inner: [0, html.length] };
  const stack = [root];
  for (const m of html.matchAll(TAG)) {
    const [text, closing, name, attrs, selfClosing] = m;
    if (!name) continue;
    const at = m.index;
    const tag = name.toLowerCase();
    if (closing) {
      const el = stack.pop()!;
      if (el.tag !== tag) throw new Error(`Unbalanced HTML: </${tag}> closes <${el.tag}>`);
      el.inner[1] = at;
      el.end = at + text.length;
      continue;
    }
    const el: Element = { tag, open: text, attrs, start: at, end: at + text.length, children: [], inner: [at + text.length, at + text.length] };
    stack.at(-1)!.children.push(el);
    if (!VOID.has(tag) && !selfClosing) stack.push(el);
  }
  if (stack.length !== 1) throw new Error("Unbalanced HTML");
  return root;
}

const attr = (el: Element, name: string) => el.attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];
const classes = (el: Element) => (attr(el, "class") ?? "").split(/\s+/).filter(Boolean);

function find(el: Element, test: (e: Element) => boolean): Element | undefined {
  for (const child of el.children) {
    const found = test(child) ? child : find(child, test);
    if (found) return found;
  }
  return undefined;
}

/** Classes that say how something is laid out, not what it is. */
const GENERIC = new Set(["r-section", "r-section-first", "r-rows", "r-wide", "r-row-wrap", "r-peeks", "r-prose", "r-lede"]);

function nameOf(el: Element): string {
  const section = attr(el, "id")?.match(/^section-(.+)$/)?.[1];
  if (section) return section;
  const own = classes(el);
  if (own.some((c) => c === "r-figure" || c === "r-lead" || c === "r-placed")) {
    const file = attr(find(el, (e) => e.tag === "img") ?? el, "src")?.match(/([^/]+?)(?:-\d+)?\.\w+$/)?.[1];
    if (file) return `figure-${file}`;
  }
  return (own.filter((c) => !GENERIC.has(c)).at(-1) ?? own[0] ?? el.tag).replace(/^r-/, "");
}

export type PageParts = {
  /** The page with `<!--part:name-->` where each part goes. */
  layout: string;
  parts: Record<string, string>;
};

const slot = (name: string) => `<!--part:${name}-->`;

/** The parts are what stands in the column of the page. The body of a case study is taken apart too. */
export function splitPage(html: string): PageParts {
  const column = find(parse(html), (el) => classes(el).includes("r-col"));
  if (!column) throw new Error("No .r-col on this page");
  const elements = column.children.flatMap((el) => (classes(el).includes("r-case-body") ? el.children : [el]));
  const parts: Record<string, string> = {};
  let layout = "";
  let at = 0;
  for (const el of elements) {
    let name = nameOf(el);
    for (let i = 2; name in parts; i++) name = `${nameOf(el)}-${i}`;
    parts[name] = html.slice(el.start, el.end);
    layout += html.slice(at, el.start) + slot(name);
    at = el.end;
  }
  return { layout: layout + html.slice(at), parts };
}

/** The page again. Without a part, `missing` stands in for it. */
export function joinPage({ layout, parts }: PageParts, missing: (name: string) => string = () => ""): string {
  return layout.replace(/<!--part:([^>]+?)-->/g, (_, name: string) => parts[name] ?? missing(name));
}

const KEPT = new Set(["h1", "h2", "h3", "h4", "p", "ul", "ol", "li", "a", "dl", "dt", "dd"]);
const DROPPED = new Set(["svg", "img", "button", "script", "style", "link", "figure", "picture"]);

/** Only the words: headings, paragraphs, lists and links, without classes or pictures. */
export function toDraft(html: string): string {
  const write = (el: Element): string => {
    let out = "";
    let at = el.inner[0];
    for (const child of el.children) {
      out += html.slice(at, child.start);
      at = child.end;
      if (DROPPED.has(child.tag) || classes(child).includes("sr-only") || attr(child, "aria-hidden") === "true") continue;
      const text = write(child);
      // A tag that is gone may have kept two words apart.
      out += KEPT.has(child.tag) ? `<${child.tag}>${text}</${child.tag}>` : ` ${text} `;
    }
    return out + html.slice(at, el.inner[1]);
  };
  return write(parse(html))
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/[ \t\n]+/g, " ")
    // Twice: a list can be left with nothing but empty items.
    .replace(/<(\w+)>\s*<\/\1>/g, "")
    .replace(/<(\w+)>\s*<\/\1>/g, "")
    .replace(/ ?(<\/?(?:h\d|p|ul|ol|li|dl|dt|dd)>) ?/g, "$1")
    .trim();
}
