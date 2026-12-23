/** The fake build log tells the truth about the rendered site. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { buildLines, type CaseStudy } from "../lib/buildLog";
import type { BuildLine } from "../lib/buildSession";
import { caseStudyFacts } from "../lib/caseStudyFacts";
import { colors } from "../lib/colors";
import { blogPosts, outsideWork, teamsWorkedWith } from "../lib/landingContent";
import { socials } from "../lib/contactContent";
import { renderedPath } from "../lib/renderedPath";
import { getArchivedWork, getMainWork, workItems } from "../lib/workData";

const PATHS = ["/", "/work", "/about", "/contact"];
const HOME = buildLines("/", 0);
/** Every build a visitor can get: one for each page with a finished version. */
const ALL = [...PATHS.map((p) => buildLines(p, 0)), ...workItems.map((w) => buildLines(`/work/${w.slug}`, 0, caseStudyFacts(w.slug)))];
const css = readFileSync("src/styles/rendered.css", "utf8").toLowerCase();
const noteOf = (lines: BuildLine[], text: string) => lines.filter((l) => l.text === text).at(-1)?.note;

/** Contrast ratio of a grey (#rrggbb) on white. */
function onWhite(hex: string) {
  const c = parseInt(hex.slice(1, 3), 16) / 255;
  return 1.05 / ((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) + 0.05);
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
    expect(noteOf(buildLines("/contact", 0), "social icons")).toBe(`${socials.length} rows: ${socials.map((s) => s.label).join(", ")}`);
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
    expect(noteOf(buildLines("/", 4), "components/rendered/Content.tsx")).toBe("all the text, with your 4 edits");
  });

  test("a build takes long enough to read and no longer than 20 seconds", () => {
    for (const lines of ALL) {
      expect(lines.reduce((sum, l) => sum + l.takes, 0) / 1000).toBeWithin(14, 20);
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

  test("the design it describes is the one in use", () => {
    expect(noteOf(HOME, "layout")).toBe("one column, 540px wide");
    expect(css).toContain("--r-col: 540px");
    expect(css).toContain("--r-wide: 800px");
    expect(noteOf(HOME, "src/styles/rendered.css")).toBe("--r-muted: #808080 → #737373");
    expect(css).toContain("--r-muted: #737373");
    expect(onWhite("#808080").toFixed(1)).toBe("3.9");
    expect(onWhite("#737373")).toBeGreaterThan(4.5);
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
