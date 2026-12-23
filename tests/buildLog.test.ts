/** The fake build log tells the truth about the rendered site. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { BUILD_LINES, CACHED_LINES } from "../lib/buildLog";
import { colors } from "../lib/colors";
import { blogPosts, outsideWork, teamsWorkedWith } from "../lib/landingContent";
import { workItems } from "../lib/workData";

const log = BUILD_LINES.map((l) => l.text).join("\n");
const cached = CACHED_LINES.map((l) => l.text).join("\n");
const css = readFileSync("src/styles/rendered.css", "utf8").toLowerCase();

describe("build log", () => {
  test("counts are right", () => {
    expect(log).toContain(`Loaded ${workItems.length} work items, ${blogPosts.length} blog posts, ${outsideWork.items.length} outside-work entries`);
    expect(log).toContain(`Teams: ${teamsWorkedWith.companies.length} companies`);
    for (const text of [log, cached]) expect(text).toContain(`/rendered/work/[slug] (${workItems.length} pages)`);
    const pages = workItems.length + 4;
    expect(log).toContain(`✓ ${pages} pages generated`);
    expect(cached).toContain(`✓ ${pages} pages intact`);
  });

  test("files it names exist", () => {
    const files = [...log.matchAll(/src\/[\w/[\].-]+\.astro/g)].map((m) => m[0]);
    expect(files.length).toBe(6);
    expect(files.filter((f) => !existsSync(f))).toEqual([]);
    for (const [name] of log.matchAll(/\b[A-Z]\w+\.tsx/g)) expect(existsSync(`components/rendered/${name}`)).toBe(true);
    for (const [name] of log.matchAll(/\b\w+Content\.ts/g)) expect(existsSync(`lib/${name}`)).toBe(true);
  });

  test("colours it names are the ones in use", () => {
    const tokens = [...log.matchAll(/(--r-\w+): (#\w{6})/g)];
    expect(tokens.length).toBeGreaterThan(3);
    for (const [, name, value] of tokens) expect(css).toMatch(new RegExp(`${name}:\\s*${value.toLowerCase()}`));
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
