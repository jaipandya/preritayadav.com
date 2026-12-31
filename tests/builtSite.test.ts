/** The API a build asks, and the site it is put together from. Run with `bun test`. See docs/built-styles.md. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PAGES, RUNS, answer, files, play, sheets } from "./api";
import { applyPatch, diff } from "../lib/builtSite/patch";
import { VARIANTS, newRunId, pickMistake, redirectRules, storeFile, variantOf } from "../lib/builtSite/routes";
import { finishedPages, get, newRun } from "../lib/builtSite/run";
import { joinPage, splitPage, toDraft } from "../lib/builtSite/html";
import { STYLE_IDS } from "../lib/builtStyles";
import { STYLE_LOGS } from "../lib/buildLogStyles";
import { getHref, isNavigable } from "../lib/canvasMeta";
import { readLastRun } from "../lib/builtSite/store";
import { contrast } from "../lib/contrast";
import { fill, headerNote, note, specimens } from "../lib/noteContent";

const json = (path: string) => JSON.parse(files.get(path)!);

describe("a build", () => {
  test.each(PAGES)("from %s ends with every page and the right stylesheet, in every variant", async (page) => {
    for (const { style, mistake } of Object.values(VARIANTS)) {
      const { run } = await play(page, style, mistake);
      expect(run.css).not.toContain("undefined");
      expect(run.css!.split("\n/*\n")[0].trimEnd()).toBe(sheets({ style, mistake }).final.trimEnd());
      const pages = finishedPages(run);
      expect(Object.keys(pages).sort()).toEqual([...PAGES].sort());
      // Put together from its sections, it is the same page as the one that comes whole.
      for (const id of PAGES) expect(pages[id]).toBe(json(`pages/${id}.json`).html);
      expect(new Set(run.requests.map((r) => r.path)).size).toBe(run.requests.length);
    }
  });

  test("an answer that never comes ends the build", async () => {
    const run = newRun("night", "contrast", "home", new AbortController().signal);
    const fetched = globalThis.fetch;
    let asked = 0;
    globalThis.fetch = (async () => (asked++, new Response("", { status: 503 }))) as unknown as typeof fetch;
    try {
      await expect(get(run, "plan")).rejects.toThrow("plan: 503");
      expect(asked).toBe(2);
      expect(() => finishedPages(run)).toThrow();
    } finally {
      globalThis.fetch = fetched;
    }
  });
});

describe("the API", () => {
  test("public/_redirects leads every run to its files", () => {
    const rules = readFileSync("public/_redirects", "utf8").split("\n").filter((line) => line.startsWith("/api"));
    expect(rules).toEqual(redirectRules());
    // One that ended in a bare `:splat` was a 404 on Cloudflare itself (lib/builtSite/routes.ts).
    for (const rule of rules) expect(rule).not.toMatch(/:splat 200$/);
  });

  test("run IDs look like IDs, say which style they are, and are never the same", () => {
    const ids = Array.from({ length: 500 }, () => newRunId({ style: "soft", mistake: "slip" }));
    expect(new Set(ids).size).toBe(500);
    for (const id of ids) {
      expect(id).toMatch(/^run_[0-9A-Za-z]{22}$/);
      expect(variantOf(id)).toEqual({ style: "soft", mistake: "slip" });
    }
    for (const variant of Object.values(VARIANTS)) expect(answer(`${RUNS}/${newRunId(variant)}/plan`)).toContain(`"style": "${variant.style}"`);
    for (const id of ["run_Zabc", "run_", "nope", "run_k/../../x", "<b>"]) expect(variantOf(id)).toBeUndefined();
    expect(storeFile("/about")).toBeUndefined();
  });

  test("a style always has the mistake it is given, and one that can be seen", () => {
    for (const style of STYLE_IDS) {
      for (const page of PAGES) {
        for (const chance of [0.1, 0.9]) expect(Object.values(VARIANTS)).toContainEqual({ style, mistake: pickMistake(style, page, () => chance) });
      }
    }
    // Only these two have the red band that its weak colour is on.
    expect(PAGES.filter((page) => pickMistake("blocks", page, () => 0) === "contrast")).toEqual(["home", "about"]);
  });

  test("every answer ends with the note, and says nothing about a run or a time", () => {
    for (const [path, body] of files) {
      if (path.endsWith(".css")) expect(body).toContain("preritayadav.com/api");
      else expect([path, Object.entries(JSON.parse(body)).at(-1)]).toEqual([path, ["note", headerNote]]);
      expect(body).not.toMatch(/run_|"created|"timestamp/);
    }
    expect(readFileSync("public/_headers", "utf8")).toContain(headerNote);
  });

  test("the contrast it reports is the contrast of the colours", () => {
    for (const { style } of Object.values(VARIANTS)) {
      const { contrast: fix } = STYLE_LOGS[style];
      const [finding] = json(`${style}/contrast/checks/1.json`).findings;
      expect(String(finding.ratio)).toBe(fix.was);
      expect(finding.ratio).toBeLessThan(finding.required);
      expect(contrast(fix.to, fix.on)).toBeGreaterThan(4.5);
      expect(finding.message).toContain(`${fix.was} to 1`);
      // Nobody knows about it before the check has run.
      expect(files.get(`${style}/contrast/plan.json`)).not.toContain(`${fix.was} to 1`);
    }
  });

  test("a change to a file is one place, and only fits the file it was made for", () => {
    const patch = diff("a\nb\nc\nd", "a\nx\ny\nd");
    expect(patch).toEqual({ line: 2, old: "b\nc", new: "x\ny" });
    expect(applyPatch("a\nb\nc\nd", patch)).toBe("a\nx\ny\nd");
    expect(() => applyPatch("a\nz\nc\nd", patch)).toThrow();
  });
});

describe("pages in parts", () => {
  const page = '<main><div class="r-col"><section class="r-section r-work"><h2>Work</h2></section><p class="r-about-outro">Bye &lt;b&gt;</p></div></main>';

  test("a page taken apart is the same page when it is put together", () => {
    const parts = splitPage(page);
    expect(Object.keys(parts.parts)).toEqual(["work", "about-outro"]);
    expect(joinPage(parts)).toBe(page);
  });

  test("words with code in them stay words", () => {
    const attack = '&lt;img src=x onerror="alert(1)"&gt;';
    const text = `<div class="r-col"><p class="r-about-outro" onclick="x()"><a href="javascript:x()" class="r">${attack}</a><script>x()</script></p></div>`;
    expect(toDraft(splitPage(text).parts["about-outro"])).toBe(`<p><a>${attack}</a></p>`);
    // `$&` and the like mean something to String.replace.
    expect(joinPage({ layout: "<!--part:a-->", parts: { a: "costs $& and $1" } })).toBe("costs $& and $1");
  });
});

describe("the note", () => {
  test("its headline is set the way each style sets its own", () => {
    for (const style of STYLE_IDS) {
      const { weight, stretch, tracking } = specimens[style];
      const css = readFileSync(STYLE_LOGS[style].css, "utf8");
      expect(css).toContain(`letter-spacing: ${tracking}em`);
      if (weight !== 400) expect(css).toContain(`font-weight: ${weight}`);
      if (stretch) expect(css).toContain(`font-stretch: ${stretch}`);
    }
  });

  test("the corners it talks about are the ones in the stylesheet, and no copy uses an em dash", () => {
    const css = readFileSync("src/styles/built/soft.css", "utf8");
    expect(css).toMatch(/--r: 36px/);
    expect(css).toMatch(/\.r-writing \.r-rows \{ padding: 12px;/);
    expect(css).toMatch(/\.r-writing \.r-row \{[^}]*border-radius: 24px/);
    expect(note.eye.corners.measure).toBe("36 outside, 12 between, 24 inside");
    expect(JSON.stringify(note)).not.toMatch(/[—–]/);
    expect(fill("{n} of {all}", { n: 1, all: 2 })).toBe("1 of 2");
  });
});

describe("nothing from outside is trusted", () => {
  const shape = (href: unknown) => ({ meta: { componentType: "button", variationId: "x", href } }) as Parameters<typeof getHref>[0];

  test("a shape only leads to a page or an email address", () => {
    for (const href of ["/work", "/rendered/about", "https://x.com/preritayadav", "mailto:hello@preritayadav.com"]) expect(getHref(shape(href))).toBe(href);
    for (const href of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "\u0001javascript:alert(1)", "data:text/html,<script>1</script>", "vbscript:x", "blob:https://x/y", "file:///etc/passwd", "https://", "", null, 7, {}]) {
      expect([href, getHref(shape(href)), isNavigable(shape(href))]).toEqual([href, null, false]);
    }
  });

  test("a last build that makes no sense is left out of the note", () => {
    const good = { id: "run_eAbc", style: "night", page: "home", took: 20000, at: "", requests: [{ path: "plan", at: 1, took: 2, bytes: 3 }], lines: [{ at: 0, kind: "say" }] };
    const read = (value: unknown) => {
      (globalThis as Record<string, unknown>).localStorage = { getItem: () => (typeof value === "string" ? value : JSON.stringify(value)) };
      return readLastRun();
    };
    expect(read(good)).toEqual(good as ReturnType<typeof readLastRun>);
    for (const bad of ["{", "null", "[]", { ...good, style: "brutal" }, { ...good, took: 1e12 }, { ...good, took: 0 }, { ...good, requests: [null] }, { ...good, lines: [{}] }, { ...good, requests: Array(600).fill(good.requests[0]) }]) expect(read(bad)).toBeUndefined();
  });
});
