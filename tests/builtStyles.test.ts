/** The looks of the built site: every build from scratch picks one the visitor has not just seen. Run with `bun test`. */
import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { STYLE_IDS } from "../lib/builtStyles";

function memoryStorage() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) } as unknown as Storage;
}
const brokenStorage = new Proxy({}, { get() { throw new Error("storage blocked"); } }) as Storage;

async function freshStyles() {
  // A new module instance per test, so the in-memory fallback starts empty.
  return import(`../lib/builtStyles?${Math.random()}`) as Promise<typeof import("../lib/builtStyles")>;
}

beforeEach(() => {
  (globalThis as Record<string, unknown>).localStorage = memoryStorage();
});

describe("picking a style", () => {
  test("a visitor sees every style before one comes back, and never the same twice in a row", async () => {
    const { pickStyle, saveStyle, savedStyle } = await freshStyles();
    let built = false;
    const seen: string[] = [];
    for (let i = 0; i < STYLE_IDS.length * 5; i++) {
      const style = pickStyle(built);
      expect(style).not.toBe(seen.at(-1) as never);
      saveStyle(style, built);
      expect(savedStyle()).toBe(style);
      seen.push(style);
      built = true;
    }
    expect(new Set(seen.slice(0, STYLE_IDS.length)).size).toBe(STYLE_IDS.length);
    expect(new Set(seen.slice(STYLE_IDS.length, STYLE_IDS.length * 2)).size).toBe(STYLE_IDS.length);
  });

  test("someone who built the site before there were styles has seen the quiet one, and gets a new one", async () => {
    const { pickStyle, savedStyle } = await freshStyles();
    for (let i = 0; i < 40; i++) expect(pickStyle(true)).not.toBe("quiet");
    expect(savedStyle()).toBe("quiet");
  });

  test("a value it does not know counts as quiet", async () => {
    const { BUILD_STYLE_KEY, STYLES_SEEN_KEY, pickStyle, savedStyle } = await freshStyles();
    localStorage.setItem(BUILD_STYLE_KEY, "brutal");
    localStorage.setItem(STYLES_SEEN_KEY, "brutal,,soft");
    expect(savedStyle()).toBe("quiet");
    expect(STYLE_IDS).toContain(pickStyle(true));
  });

  test("with blocked storage the style still holds for this page view", async () => {
    (globalThis as Record<string, unknown>).localStorage = brokenStorage;
    const { pickStyle, saveStyle, savedStyle } = await freshStyles();
    expect(STYLE_IDS).toContain(pickStyle(false));
    expect(savedStyle()).toBe("quiet");
    saveStyle("night", false);
    expect(savedStyle()).toBe("night");
  });
});

test("every style has a stylesheet of its own", () => {
  for (const style of STYLE_IDS.filter((id) => id !== "quiet")) {
    expect(readFileSync(`src/styles/built/${style}.css`, "utf8")).toContain(`html[data-style="${style}"]`);
  }
});

test("a rendered page is an empty shell: what a build makes does not come with it", () => {
  const layout = readFileSync("src/layouts/Rendered.astro", "utf8");
  expect([...layout.matchAll(/import "([^"]+\.css)"/g)].map((m) => m[1])).toEqual(["../styles/built/base.css", "../styles/built/gate.css"]);
});
