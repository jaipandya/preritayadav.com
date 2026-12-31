/** The fake build log tells the truth about the rendered site. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { buildLines, excerpt, FILE_TOKENS, type CaseStudy } from "../lib/buildLog";
import { previewState } from "../lib/buildPreview";
import { STYLE_LOGS } from "../lib/buildLogStyles";
import { STYLE_IDS, type StyleId } from "../lib/builtStyles";
import type { BuildLine } from "../lib/buildSession";
import { caseStudyFacts } from "../lib/caseStudyFacts";
import { colors } from "../lib/colors";
import { blogPosts, outsideWork, teamsWorkedWith } from "../lib/landingContent";
import { socials } from "../lib/contactContent";
import { renderedPath } from "../lib/renderedPath";
import { getArchivedWork, getMainWork, workItems } from "../lib/workData";

const PATHS = ["/", "/work", "/about", "/contact"];
const HOME = buildLines("/", 0);
/** Every build a visitor can get: one for each page with a finished version, in each style. */
const ALL = STYLE_IDS.flatMap((style) => [
  ...PATHS.map((p) => buildLines(p, 0, undefined, style)),
  ...workItems.map((w) => buildLines(`/work/${w.slug}`, 0, caseStudyFacts(w.slug), style)),
]);
const noteOf = (lines: BuildLine[], text: string) => lines.filter((l) => l.text === text).at(-1)?.note;

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Contrast ratio of two colours (#rrggbb). */
function contrast(one: string, other: string) {
  const [light, dark] = [luminance(one), luminance(other)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe("build log", () => {
  test("counts are right", () => {
    const projects = workItems.filter((w) => w.featured).length;
    expect(noteOf(HOME, "lib/landingContent.ts")).toBe(`${projects} projects, ${blogPosts.length} posts, ${teamsWorkedWith.companies.length} teams`);
    expect(noteOf(HOME, "lib/workData.ts")).toBe(`${workItems.length} case studies`);
    expect(noteOf(HOME, "astro build")).toBe(`${workItems.length + 4} pages`);
    const turns = (path: string) => buildLines(path, 0).filter((l) => l.kind === "turn").map((l) => l.text);
    expect(turns("/")).toEqual(expect.arrayContaining([
      `${projects} project cards`, `${blogPosts.length} posts`, `${outsideWork.items.length} stories outside work`, `${teamsWorkedWith.companies.length} team logos`,
    ]));
    expect(turns("/work")).toEqual(expect.arrayContaining([`${getMainWork().length} project cards`, `${getArchivedWork().length} older projects`]));
    for (const style of STYLE_IDS) expect(noteOf(buildLines("/contact", 0, undefined, style), "social icons")).toMatch(new RegExp(`^${socials.length} \\w+: ${socials.map((s) => s.label).join(", ")}$`));
  });

  test("it explains the page the visitor is on, and writes that one first", () => {
    const file = (path: string, facts?: CaseStudy) => {
      const lines = buildLines(path, 0, facts);
      return lines[lines.findLastIndex((l) => l.kind === "turn") + 1].text;
    };
    expect([...PATHS, "/meta/typography"].map((p) => file(p))).toEqual([
      "src/pages/rendered.astro", "src/pages/rendered/work.astro", "src/pages/rendered/about.astro", "src/pages/rendered/contact.astro", "src/pages/rendered.astro",
    ]);
    for (const work of workItems) {
      const facts = caseStudyFacts(work.slug)!;
      const lines = buildLines(`/work/${work.slug}`, 0, facts);
      expect(file(`/work/${work.slug}`, facts)).toBe("src/pages/rendered/work/[slug].astro");
      expect(lines.some((l) => l.text.includes(`the ${work.company} case study`))).toBe(true);
      expect(lines.some((l) => /screenshot/.test(l.text))).toBe(facts.screenshots > 0);
    }
  });

  test("a page that is only a sketch leads to the finished home page", () => {
    expect(["/", "/work", "/work/bird-tab", "/about", "/meta/typography", "/blog/ux-research"].map(renderedPath)).toEqual([
      "/rendered", "/rendered/work", "/rendered/work/bird-tab", "/rendered/about", "/rendered", "/rendered",
    ]);
  });

  test("it reports the visitor's own edits", () => {
    expect([0, 1, 4].map((n) => noteOf(buildLines("/", n), "your canvas"))).toEqual(["no edits yet", "1 edit of yours", "4 edits of yours"]);
    expect(noteOf(buildLines("/", 4), "components/rendered/Content.tsx")).toBe("with your 4 edits");
  });

  test("a build takes long enough to read and no longer than 24 seconds", () => {
    for (const lines of ALL) {
      expect(lines.reduce((sum, l) => sum + l.takes, 0) / 1000).toBeWithin(18, 24);
      expect(lines.every((l) => l.takes > 0 || l.kind === "done")).toBe(true);
    }
  });

  test("files it names exist, and every rendered page is written once", () => {
    const pages = readdirSync("src/pages", { recursive: true }).map((f) => `src/pages/${f}`).filter((f) => /rendered.*\.astro$/.test(f)).sort();
    for (const lines of ALL) {
      const files = lines.filter((l) => l.kind !== "run" && l.text.includes("/")).map((l) => l.text);
      expect(files.filter((f) => !existsSync(f))).toEqual([]);
      expect(files.filter((f) => f.startsWith("src/pages")).sort()).toEqual(pages);
    }
  });

  /** What the CSS of a style has to contain for its lines to be true. */
  const PROOF: Record<StyleId, string[]> = {
    quiet: ["--r-col: 540px", "--r-wide: 800px", "var(--font-r-sans)", "var(--font-r-mono)"],
    soft: ["--w: 1160px", "var(--font-onest)", "position: sticky"],
    editorial: ["204px", "var(--font-newsreader)", "font-style: italic", "--blue:"],
    blocks: ["--w: 100%", "var(--font-archivo)", "font-stretch: 125%", "font-weight: 900", "--red:", "--pink:", "--sky:", "--green:", "--yellow:"],
    night: ["--w: 1440px", "var(--font-instrument)", "--peach:", "animation-timeline: view()"],
    blush: ["--w: 1080px", "2px solid", "var(--font-young)", "var(--font-figtree)", "#r-two-inks"],
  };

  test.each([...STYLE_IDS])("the design it describes is the one in use: %s", (style) => {
    const { css: file, contrast: fix } = STYLE_LOGS[style];
    const css = readFileSync(file, "utf8").toLowerCase();
    expect(PROOF[style].filter((part) => !css.includes(part))).toEqual([]);
    expect(css).toContain(`${fix.token}: ${fix.to}`);
    expect(css).toContain(fix.on === "#ffffff" ? "#fff" : fix.on);
    expect(contrast(fix.from, fix.on).toFixed(1)).toBe(fix.was);
    expect(contrast(fix.to, fix.on)).toBeGreaterThan(4.5);
    const lines = buildLines("/", 0, undefined, style);
    expect(noteOf(lines, file)).toBe(`${fix.token}: ${fix.from} → ${fix.to}`);
    expect(lines.some((l) => l.text === STYLE_LOGS[style].idea)).toBe(true);
  });

  test("no copy uses an em dash", () => {
    expect(JSON.stringify(ALL)).not.toMatch(/[—–]/);
  });
});

describe("a build of its own", () => {
  /** Repeatable random numbers. */
  const seeded = (seed: number) => () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const visitor = { edits: 2, words: ["Say hello", "Things I wrote"], removed: 1, drawings: 0, last: "night", width: 390 } as const;
  const text = (lines: BuildLine[]) => lines.map((l) => `${l.text} ${l.note ?? ""}`).join("\n");

  test("no two builds are the same, and each is a comfortable length", () => {
    const builds = Array.from({ length: 60 }, (_, i) => buildLines("/", 0, undefined, STYLE_IDS[i % STYLE_IDS.length], { random: seeded(i + 1) }));
    for (const lines of builds) expect(lines.reduce((sum, l) => sum + l.takes, 0) / 1000).toBeWithin(18, 24);
    for (const style of STYLE_IDS) {
      const same = Array.from({ length: 12 }, (_, i) => buildLines("/", 0, undefined, style, { random: seeded(i * 77 + 5) }));
      expect(new Set(same.map((lines) => lines.map((l) => l.takes).join())).size).toBe(12);
      expect(new Set(same.map(text)).size).toBeGreaterThan(5);
    }
  });

  test("it reacts to what the visitor did, and to the look they had", () => {
    const said = text(buildLines("/contact", 2, undefined, "soft", { visitor: { ...visitor, words: [...visitor.words] } }));
    expect(said).toContain('"Say hello" and "Things I wrote"');
    expect(said).toContain("You took one thing out");
    expect(said).toContain(STYLE_LOGS.night.name);
    expect(said).toContain("on a phone");
    const quiet = text(buildLines("/contact", 0, undefined, "soft", { visitor: { edits: 0, words: [], removed: 0, drawings: 0, width: 1440 } }));
    expect(quiet).not.toMatch(/You wrote|You took|Last time|on a phone/);
  });

  test("the mistake it finds is in the code it wrote, and the fix is in the stylesheet", () => {
    for (const style of STYLE_IDS) {
      const { css, contrast: fix, slip } = STYLE_LOGS[style];
      const source = readFileSync(css, "utf8");
      expect(excerpt(source, fix)).toContain(`${fix.token}: ${fix.from};`);
      expect(excerpt(source)).toContain(`${fix.token}: ${fix.to};`);
      if (slip) expect(source).toContain(slip.to);
    }
  });

  test("the tokens fit the files, and the mistake can be seen on the page", () => {
    const parts: Record<string, string> = { "rendered.astro": "HomePage", "work.astro": "WorkPage", "[slug].astro": "CaseStudyPage", "about.astro": "AboutPage", "contact.astro": "ContactPage" };
    for (const [file, tokens] of Object.entries(FILE_TOKENS)) {
      const page = file.startsWith("src/pages") ? parts[file.split("/").at(-1)!] : undefined;
      const size = readFileSync(file, "utf8").length + (page ? readFileSync(`components/rendered/pages/${page}.tsx`, "utf8").length : 0);
      expect(tokens / (size / 4)).toBeWithin(0.7, 1.4);
    }
    for (const [path, seen] of [["/", true], ["/about", true], ["/work", false], ["/contact", false]] as const) {
      expect(buildLines(path, 0, undefined, "blocks").some((l) => l.step === "mistake")).toBe(seen);
    }
  });

  test("the preview fills in with the log and ends as the finished page", () => {
    const all = buildLines("/", 0, undefined, "night");
    const at = (n: number, phase: "running" | "done" = "running") =>
      previewState({ lines: all.slice(0, n), phase, style: "night", parts: all.flatMap((l) => l.shows ?? []), flawed: true });
    const after = (step: string) => all.findIndex((l) => l.step === step) + 2;
    expect(at(1).css).toContain("display:none");
    expect(at(after("words")).bare).toBe(true);
    expect(at(after("layout")).bare).toBe(false);
    expect(at(after("layout")).css).toContain("Times New Roman");
    expect(at(after("typeface")).css).not.toContain("Times New Roman");
    expect(at(after("colours")).css).toContain(".r-col .r-teams");
    expect(at(after("rest")).css).not.toContain(".r-teams");
    expect(at(after("mistake")).css).toContain("--r-muted:#7d6a7d");
    expect(at(after("fixed")).css).not.toContain("--r-muted");
    expect(at(all.length, "done")).toEqual({ bare: false, css: "", look: "body" });
  });
});

test("the theme and the canvas share their ink and paper", () => {
  const globals = readFileSync("src/styles/globals.css", "utf8");
  expect(globals).toContain(`--color-foreground: ${colors.ink};`);
  expect(globals).toContain(`--color-background: ${colors.paper};`);
});

test("the font every canvas page loads stays small", () => {
  expect(statSync("public/fonts/loranthus-latin.woff2").size).toBeLessThan(45_000);
});
