/** The fake build log tells the truth about the rendered site. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { PAGES, files, play } from "./api";
import { changeNote, excerpt, FILE_TOKENS, type Run as Own } from "../lib/buildLog";
import { previewState } from "../lib/buildPreview";
import { STYLE_LOGS } from "../lib/buildLogStyles";
import { pageId, pagePath } from "../lib/builtSite/routes";
import { STYLE_IDS, type StyleId } from "../lib/builtStyles";
import type { BuildLine } from "../lib/buildSession";
import { caseStudyFacts } from "../lib/caseStudyFacts";
import { colors } from "../lib/colors";
import { contrast } from "../lib/contrast";
import { blogPosts, outsideWork, teamsWorkedWith } from "../lib/landingContent";
import { socials } from "../lib/contactContent";
import { renderedPath } from "../lib/renderedPath";
import { getArchivedWork, getMainWork, workItems } from "../lib/workData";

/** The lines of a build from this page. */
const linesOf = async (page: string, style: StyleId = "quiet", edits = 0, own: Own = {}, mistake: "contrast" | "slip" = "contrast") =>
  (await play(page, style, mistake, edits, own)).lines;
const HOME = await linesOf("home");
/** Every build a visitor can get: one for each page with a finished version, in each style. */
const ALL = await Promise.all(STYLE_IDS.flatMap((style) => PAGES.map((page) => ({ page, style }))).map(async ({ page, style }) => ({ page, style, lines: await linesOf(page, style) })));
const noteOf = (lines: BuildLine[], text: string) => lines.filter((l) => l.text === text).at(-1)?.note;

describe("build log", () => {
  test("counts are right", async () => {
    const projects = workItems.filter((w) => w.featured).length;
    expect(noteOf(HOME, "lib/landingContent.ts")).toBe(`${projects} projects, ${blogPosts.length} posts, ${teamsWorkedWith.companies.length} teams`);
    expect(noteOf(HOME, "lib/workData.ts")).toBe(`${workItems.length} case studies`);
    expect(noteOf(HOME, "astro build")).toBe(`${workItems.length + 4} pages`);
    const turns = async (page: string) => (await linesOf(page)).filter((l) => l.kind === "turn").map((l) => l.text);
    expect(await turns("home")).toEqual(expect.arrayContaining([
      `${projects} project cards`, `${blogPosts.length} posts`, `${outsideWork.items.length} stories outside work`, `${teamsWorkedWith.companies.length} team logos`,
    ]));
    expect(await turns("work")).toEqual(expect.arrayContaining([`${getMainWork().length} project cards`, `${getArchivedWork().length} older projects`]));
    for (const style of STYLE_IDS) expect(noteOf(await linesOf("contact", style), "social icons")).toMatch(new RegExp(`^${socials.length} \\w+: ${socials.map((s) => s.label).join(", ")}$`));
  });

  test("it explains the page the visitor is on, and writes that one first", () => {
    const FILES: Record<string, string> = { home: "src/pages/rendered.astro", work: "src/pages/rendered/work.astro", about: "src/pages/rendered/about.astro", contact: "src/pages/rendered/contact.astro" };
    for (const { page, lines } of ALL) {
      expect(lines[lines.findLastIndex((l) => l.kind === "turn") + 1].text).toBe(FILES[page] ?? "src/pages/rendered/work/[slug].astro");
      const work = workItems.find((w) => page === `work/${w.slug}`);
      if (!work) continue;
      expect(lines.some((l) => l.text.includes(`the ${work.company} case study`))).toBe(true);
      expect(lines.some((l) => /screenshot/.test(l.text))).toBe(caseStudyFacts(work.slug)!.screenshots > 0);
    }
  });

  test("every part it turns to is on the finished page", () => {
    for (const { page, lines } of ALL.slice(0, PAGES.length)) {
      const { html } = JSON.parse(files.get(`pages/${page}.json`)!) as { html: string };
      const classes = new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)));
      for (const { shows } of lines) {
        // One of a list is enough: the last case study has no pair of next projects.
        const found = !shows || shows.split(",").some((part) => [...part.replace(/:not\([^)]*\)/g, "").matchAll(/\.([\w-]+)/g)].every((m) => classes.has(m[1])));
        if (!found) throw new Error(`${page}: ${shows} is not on the page`);
      }
    }
  });

  test("a page that is only a sketch leads to the finished home page", () => {
    expect(PAGES.map((page) => pageId(pagePath(page)))).toEqual(PAGES);
    expect(["/", "/work", "/work/bird-tab", "/about", "/meta/typography", "/blog/ux-research"].map(renderedPath)).toEqual([
      "/rendered", "/rendered/work", "/rendered/work/bird-tab", "/rendered/about", "/rendered", "/rendered",
    ]);
  });

  test("it reports the visitor's own edits", async () => {
    expect(await Promise.all([0, 1, 4].map(async (n) => noteOf(await linesOf("home", "quiet", n), "your canvas")))).toEqual(["no edits yet", "1 edit of yours", "4 edits of yours"]);
    expect(noteOf(await linesOf("home", "quiet", 4), "components/rendered/Content.tsx")).toBe("with your 4 edits");
  });

  test("a build takes long enough to read and no longer than 24 seconds", () => {
    for (const { lines } of ALL) {
      expect(lines.reduce((sum, l) => sum + l.takes, 0) / 1000).toBeWithin(18, 24);
      expect(lines.every((l) => l.takes > 0 || l.kind === "done")).toBe(true);
    }
  });

  test("files it names exist, and every rendered page is written once", () => {
    const pages = readdirSync("src/pages", { recursive: true }).map((f) => `src/pages/${f}`).filter((f) => /rendered.*\.astro$/.test(f)).sort();
    for (const { lines } of ALL) {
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
    const { lines } = ALL.find((build) => build.style === style)!;
    expect(lines.some((l) => l.kind === "edit" && l.text === file)).toBe(true);
    expect(lines.some((l) => l.text === STYLE_LOGS[style].idea)).toBe(true);
    // The check fails, it says why, changes the line, and the check passes.
    expect(lines.slice(-6, -2).map((l) => [l.kind, l.note ?? l.text])).toEqual([
      ["run", "1 problem"], ["say", `${fix.say}: ${fix.was} to 1, and it needs 4.5. Fixing it.`], ["edit", expect.stringContaining(" → ")], ["run", "all good"],
    ]);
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
  const visitor = { edits: 2, words: ["Say hello", "Things I wrote"], removed: 1, drawings: 0, last: { style: "night" as const, name: STYLE_LOGS.night.name }, width: 390 };
  const text = (lines: BuildLine[]) => lines.map((l) => `${l.text} ${l.note ?? ""}`).join("\n");

  test("no two builds are the same, and each is a comfortable length", async () => {
    const builds = await Promise.all(Array.from({ length: 60 }, (_, i) => linesOf("home", STYLE_IDS[i % STYLE_IDS.length], 0, { random: seeded(i + 1) })));
    for (const lines of builds) expect(lines.reduce((sum, l) => sum + l.takes, 0) / 1000).toBeWithin(18, 24);
    for (const style of STYLE_IDS) {
      const same = await Promise.all(Array.from({ length: 12 }, (_, i) => linesOf("home", style, 0, { random: seeded(i * 77 + 5) })));
      expect(new Set(same.map((lines) => lines.map((l) => l.takes).join())).size).toBe(12);
      expect(new Set(same.map(text)).size).toBeGreaterThan(5);
    }
  });

  test("it reacts to what the visitor did, and to the look they had", async () => {
    const said = text(await linesOf("contact", "soft", 2, { visitor }));
    expect(said).toContain('"Say hello" and "Things I wrote"');
    expect(said).toContain("You took one thing out");
    expect(said).toContain(STYLE_LOGS.night.name);
    expect(said).toContain("on a phone");
    const quiet = text(await linesOf("contact", "soft", 0, { visitor: { edits: 0, words: [], removed: 0, drawings: 0, width: 1440 } }));
    expect(quiet).not.toMatch(/You wrote|You took|Last time|on a phone/);
  });

  test("the lines it types are from the stylesheet, and the fix is short enough to read", () => {
    for (const style of STYLE_IDS) {
      for (const mistake of style === "quiet" ? ["contrast"] : ["contrast", "slip"]) {
        const css = files.get(`${JSON.parse(files.get(`${style}/${mistake}/plan.json`)!).stylesheet.replace("artifacts/", "")}.css`)!;
        expect(excerpt(css).length).toBeWithin(7, 10);
        for (const line of excerpt(css)) expect([css.includes(line), line]).toEqual([true, expect.stringMatching(/^--[\w-]+: .+;$/)]);
        const change = changeNote(JSON.parse(files.get(`${style}/${mistake}/patches/1.json`)!));
        expect(change).toMatch(/^\S.* → \S/);
        expect(change.length).toBeLessThan(130);
      }
    }
    expect(changeNote({ old: "  --a: #111;", new: "  --a: #222;" })).toBe("--a: #111 → #222");
  });

  test("the tokens fit the files", () => {
    const parts: Record<string, string> = { "rendered.astro": "HomePage", "work.astro": "WorkPage", "[slug].astro": "CaseStudyPage", "about.astro": "AboutPage", "contact.astro": "ContactPage" };
    for (const [file, tokens] of Object.entries(FILE_TOKENS)) {
      const page = file.startsWith("src/pages") ? parts[file.split("/").at(-1)!] : undefined;
      const size = readFileSync(file, "utf8").length + (page ? readFileSync(`components/rendered/pages/${page}.tsx`, "utf8").length : 0);
      const share = tokens / (size / 4);
      if (share < 0.7 || share > 1.4) throw new Error(`${file}: ${tokens} tokens said, about ${Math.round(size / 4)} in the file`);
    }
  });

  test("the preview only shows what has come back, and ends as the finished page", async () => {
    const { run, lines } = await play("home", "night");
    const at = (n: number, phase: "running" | "done" = "running") => previewState({ lines: lines.slice(0, n), phase, run });
    const after = (step: string) => lines.findIndex((l) => l.step === step) + 2;
    expect(at(1).stage).toBe("blank");
    expect(previewState({ lines, phase: "running" }).stage).toBe("blank");
    expect(at(after("words"))).toMatchObject({ stage: "draft", shown: [] });
    expect(at(after("words")).css).not.toContain("1440px");
    expect(at(after("layout")).css).toContain("max-width:1440px");
    expect(at(after("layout")).css).not.toContain("--font-instrument");
    expect(at(after("typeface")).css).toContain("--font-instrument");
    expect(at(after("colours")).css).toContain("#170f1c");
    expect(at(after("theme")).stage).toBe("page");
    expect(at(lines.length, "done")).toMatchObject({ stage: "page", look: "body", shown: expect.arrayContaining(run.context!.sections) });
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
