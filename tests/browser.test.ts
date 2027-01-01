/**
 * The built site in a real Chrome, over the DevTools protocol: what a fake DOM cannot see (fonts, real touch and
 * mouse input, navigation, page errors). Skipped unless SITE_URL points at a running build:
 *
 *   bun run build && bun run preview
 *   SITE_URL=http://localhost:4330 bun test tests/browser.test.ts
 *
 * Set CHROME to use another Chrome than the shared Chrome for Testing.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { BUILD_DONE_KEY } from "../lib/buildFlag";
import { HIDDEN_KEY, MEMORY_KEY } from "../lib/cursor/memory";

const SITE = process.env.SITE_URL?.replace(/\/$/, "");
const CHROME =
  process.env.CHROME ??
  join(homedir(), ".cache/puppeteer/chrome-stable/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");

setDefaultTimeout(30_000);

let chrome: ReturnType<typeof Bun.spawn> | undefined;
let profile: string | undefined;
let socket: WebSocket | undefined;
let nextId = 0;
const pending = new Map<number, (message: { result?: unknown; error?: { message: string } }) => void>();
/** Uncaught errors on the current page. */
let errors: string[] = [];
let requests: string[] = [];

function send<T = Record<string, unknown>>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, (m) => {
      pending.delete(id);
      if (m.error) reject(new Error(`${method}: ${m.error.message}`));
      else resolve(m.result as T);
    });
    socket!.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate<T>(expression: string): Promise<T> {
  const r = await send<{ result: { value: T } }>("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  return r.result.value;
}

/** Wait until the expression is truthy in the page, and return its value. */
async function until<T>(expression: string, timeout = 5_000): Promise<T> {
  const end = Date.now() + timeout;
  for (;;) {
    // An element cannot be returned by value, so it counts as true. The page may be navigating: try again.
    const value = await evaluate<T>(`((v) => (v instanceof Node ? true : v))(${expression})`).catch(() => null);
    if (value) return value as T;
    if (Date.now() > end) throw new Error(`Timed out waiting for: ${expression}`);
    await Bun.sleep(50);
  }
}

/** A rendered page is a shell: wait for the gate, or for React to have taken over the page in it. */
const SETTLED = `((shell) => !shell || document.querySelector(".r-gate")?.checkVisibility() || Object.keys(shell).some((k) => k.startsWith("__reactContainer")))(document.getElementById("built-page"))`;

async function open(path: string) {
  await send("Page.navigate", { url: "about:blank" });
  await until("location.href === 'about:blank'");
  errors = [];
  requests = [];
  await send("Page.navigate", { url: SITE + path });
  await until(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete" && document.fonts.status === "loaded" && ${SETTLED}`);
}

/** Open a canvas page with nothing saved, once its shapes are drawn. */
async function openCanvas(path: string) {
  await open(path);
  await until("document.querySelector('.cv-shape')");
}

async function size(width: number, height: number, touch: boolean) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch });
  await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
}

type Point = { x: number; y: number };
const center = (element: string) =>
  until<Point>(`(() => { const r = (${element})?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);

const mouse = (type: string, x: number, y: number) =>
  send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });

async function drag(...points: Array<[number, number]>) {
  await mouse("mousePressed", ...points[0]);
  for (const p of points.slice(1)) await mouse("mouseMoved", ...p);
  await mouse("mouseReleased", ...points[points.length - 1]);
}

async function tap({ x, y }: Point) {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function key(k: string) {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, text: k.length === 1 ? k : undefined });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k });
}

/** Strokes and typed text saved for the current page. */
const SAVED = `Object.keys(localStorage).filter((k) => k.startsWith("prerita-wip-"))
  .flatMap((k) => Object.values(JSON.parse(localStorage[k]).document.store))
  .filter((r) => r.type === "draw" || r.type === "text")
  .map((r) => ({ type: r.type, color: r.props.color, text: r.props.text }))`;
const CARD = "document.querySelector('.cv-shape[data-shape-type*=\"card\"]')";

/** The visible button with this text. */
const button = (text: string) => `[...document.querySelectorAll("button")].find((b) => b.checkVisibility() && /${text}/i.test(b.textContent))`;

/** Chrome on a server has no mouse, so it says it cannot hover and the site shows its touch menus. Say there is a mouse. */
const HAS_MOUSE = "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4";

describe.skipIf(!SITE)("in Chrome", () => {
  beforeAll(async () => {
    profile = mkdtempSync(join(tmpdir(), "prerita-chrome-"));
    chrome = Bun.spawn(
      [CHROME, "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--use-mock-keychain", "--password-store=basic", "--no-first-run", "--mute-audio", HAS_MOUSE, "about:blank"],
      { stdout: "ignore", stderr: "ignore" }
    );
    // Chrome writes the port it picked here. It can take a while on GitHub's machines.
    let port = "";
    for (let i = 0; i < 400 && !port; i++) {
      await Bun.sleep(100);
      port = (await Bun.file(join(profile, "DevToolsActivePort")).text().catch(() => "")).split("\n")[0];
    }
    if (!port) throw new Error("Chrome did not start");
    const targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as Array<{ type: string; webSocketDebuggerUrl: string }>;
    socket = new WebSocket(targets.find((t) => t.type === "page")!.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket!.onopen = resolve;
      socket!.onerror = reject;
    });
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(String(data));
      if (m.id) pending.get(m.id)?.(m);
      else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      else if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
    };
    for (const domain of ["Page", "Runtime", "Network"]) await send(`${domain}.enable`);
  }, 60_000);

  afterAll(async () => {
    socket?.close();
    chrome?.kill();
    await chrome?.exited;
    if (profile) rmSync(profile, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await size(1440, 900, false);
    await open("/robots.txt");
    // Prerita's cursor stays away, except in its own tests: it draws, talks and makes sounds.
    await evaluate(`localStorage.clear(); localStorage.setItem("${HIDDEN_KEY}", "1")`);
  });

  test.each(["/", "/work", "/about", "/contact", "/work/fitpass-partner-app", "/meta/typography", "/meta/ui-components"])(
    "%s draws its canvas without errors",
    async (path) => {
      await openCanvas(path);
      expect(errors).toEqual([]);
      // Quickdraw's own font is never used here, so it must not be downloaded.
      expect(requests.filter((r) => /baskerville/i.test(r))).toEqual([]);
      // Only the Latin half of the handwriting font: the rest is for visitors who type other letters.
      expect(requests.filter((r) => r.includes("/fonts/")).map((r) => r.split("/").at(-1))).toEqual(["loranthus-latin.woff2"]);
    }
  );

  test("the pencil drawings load, move with the select tool, and open their case study", async () => {
    const drawings = "[...document.querySelectorAll('.cv-shape img[src*=\"/drawings/\"]')]";
    for (const [path, least] of [["/about", 1], ["/work", 2], ["/", 2]] as const) {
      await openCanvas(path);
      await until(`${drawings}.filter((i) => i.complete && i.naturalWidth > 0).length >= ${least}`);
    }
    const spot = () => evaluate<{ x: number; y: number }>(`(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 }))(${drawings}[0].getBoundingClientRect())`);
    const before = await spot();
    // Saving waits half a second after a change.
    const saved = `localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("prerita-wip-landing")))`;
    await until(`!!${saved}`);
    await evaluate(`window.savedBefore = ${saved}`);
    await key("v");
    await drag([before.x, before.y], [before.x - 40, before.y + 30]);
    const after = await spot();
    expect([Math.round(after.x - before.x), Math.round(after.y - before.y)]).toEqual([-40, 30]);
    await until(`${saved} !== window.savedBefore`);
    // The moved drawing is still there after a visit, and the page is back in browse mode.
    await openCanvas("/");
    await until(`${drawings}.some((i) => i.src.includes("desk") && i.naturalWidth > 0)`);
    expect(Math.round((await spot()).x - before.x)).toBe(-40);
    const card = await center(`${drawings}.find((i) => i.src.includes("fitpass"))`);
    await drag([card.x, card.y]);
    await until("location.pathname === '/work/fitpass-partner-app'");
    expect(errors).toEqual([]);
  });

  test("/rendered shows its content without errors", async () => {
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1")`);
    await open("/rendered");
    expect(await evaluate<string>("document.querySelector('main').textContent")).toContain("Prerita");
    expect(errors).toEqual([]);
  });

  test("the round back button on a case study lines up with the bar at every width", async () => {
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1")`);
    for (const width of [640, 1024, 1440, 1920]) {
      await size(width, 900, false);
      await open("/rendered/work/fitpass-partner-app");
      await evaluate("window.scrollTo(0, 600)");
      await until("(() => { const b = document.querySelector('.r-float-back[data-visible=true]'); return b && b.getAnimations().length === 0; })()");
      const [gap, offCentre, left] = await evaluate<number[]>(`(() => {
        const [back, bar] = [".r-float-back", ".r-bar"].map((s) => document.querySelector(s).getBoundingClientRect());
        return [bar.left - back.right, back.top + back.height / 2 - (bar.top + bar.height / 2), back.left];
      })()`);
      expect(gap).toBeCloseTo(12, 0);
      expect(offCentre).toBeCloseTo(0, 0);
      expect(left).toBeGreaterThanOrEqual(0);
    }
  });

  test("pointing at a featured project shows its preview and moves nothing", async () => {
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1")`);
    for (const width of [1120, 1440]) {
      await size(width, 900, false);
      await open("/rendered");
      await until("[...document.querySelectorAll('.r-col > *')].every((e) => e.getAnimations().length === 0)");
      const layout = "JSON.stringify([document.documentElement.scrollWidth, document.documentElement.scrollHeight, ...[...document.querySelectorAll('main .r-row')].map((r) => r.getBoundingClientRect().top)])";
      const before = await evaluate<string>(layout);
      const [x, y] = await evaluate<number[]>("(() => { const r = document.querySelector('.r-peeks .r-row').getBoundingClientRect(); return [r.x + 60, r.y + 20]; })()");
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
      await until("getComputedStyle(document.querySelector('.r-peek')).opacity === '1'");
      expect(await evaluate<string>(layout)).toBe(before);
      const [left, right] = await evaluate<number[]>("(() => { const p = document.querySelector('.r-peek').getBoundingClientRect(), r = document.querySelector('.r-peeks .r-row').getBoundingClientRect(); return [p.left - r.right, innerWidth - p.right]; })()");
      expect(left).toBeGreaterThan(0);
      expect(right).toBeGreaterThan(0);
    }
  });

  test("the section index of a case study follows the reader and leads to each section", async () => {
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1")`);
    await size(1240, 900, false);
    const current = "document.querySelector('.r-index [aria-current]')?.textContent";
    // Ema's sections are short, so its last ones cannot reach the top of the window.
    for (const slug of ["ema-persona-chatbot", "fitpass-partner-app"]) {
      await open(`/rendered/work/${slug}`);
      const links = await evaluate<string[]>("[...document.querySelectorAll('.r-index a')].map((a) => a.textContent)");
      expect(links).toEqual(await evaluate<string[]>("[...document.querySelectorAll('.r-block h2')].map((h) => h.textContent)"));
      for (const [i, name] of links.entries()) {
        await evaluate(`document.querySelectorAll('.r-index a')[${i}].click()`);
        await Bun.sleep(150);
        expect(await evaluate<string>(current)).toBe(name);
        const top = await evaluate<number>(`document.querySelectorAll('.r-block')[${i}].getBoundingClientRect().top`);
        expect(top).toBeWithin(0, 900);
      }
      // Scrolling, without the links: from the first section to the last.
      await evaluate("window.scrollTo(0, 0)");
      await until(`${current} === ${JSON.stringify(links[0])}`);
      await evaluate("window.scrollTo(0, 1e6)");
      await until(`${current} === ${JSON.stringify(links.at(-1))}`);
    }
    const clear = await evaluate<number>("document.querySelector('.r-wide').getBoundingClientRect().left - document.querySelector('.r-index').getBoundingClientRect().right");
    expect(clear).toBeGreaterThan(0);
    await size(1024, 900, false);
    expect(await evaluate("document.querySelector('.r-index').checkVisibility()")).toBe(false);
  });

  test("an unknown address shows the 404 canvas with that address in the frame", async () => {
    await openCanvas("/nope");
    await until("document.body.innerText.includes('preritayadav.com/nope')");
    expect(errors).toEqual([]);
  });

  test("/rendered shows the build gate until a build has run, and the page after that", async () => {
    const shown = (selector: string) => evaluate<boolean>(`!!document.querySelector("${selector}")?.checkVisibility()`);
    await open("/rendered");
    expect([await shown(".r-gate"), await shown("main")]).toEqual([true, false]);
    expect(await evaluate("[...document.querySelectorAll('main, [role=main]')].filter((e) => e.checkVisibility()).length")).toBe(1);
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1")`);
    await open("/rendered");
    expect([await shown(".r-gate"), await shown("main")]).toEqual([false, true]);
  });

  test("a build keeps running from page to page, then opens the rendered page with the canvas edits", async () => {
    await openCanvas("/contact");
    const press = async (element: string) => {
      const { x, y } = await center(element);
      await drag([x, y]);
    };
    // Edit the title on the canvas: double click, select all, type, leave.
    const title = await center("[...document.querySelectorAll('.cv-shape')].find((s) => /Get in touch/.test(s.textContent))");
    await key("v");
    for (const clickCount of [1, 2]) {
      await send("Input.dispatchMouseEvent", { type: "mousePressed", ...title, button: "left", clickCount });
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...title, button: "left", clickCount });
    }
    await until("document.querySelector('.cv-shape[data-editing] textarea')");
    await evaluate("document.querySelector('.cv-shape[data-editing] textarea').select()");
    await send("Input.insertText", { text: "Say hello" });
    await key("Escape");
    await until(`Object.values(localStorage).some((v) => v.includes("Say hello"))`);

    await press(button("^Build$"));
    // The preview beside the log is the real page, with the visitor's words. The agent has read them too.
    await until("document.querySelector('.build-preview iframe')?.contentDocument?.querySelector('main h1')?.textContent === 'Say hello'", 25_000);
    await until(`document.querySelector('.build-terminal-scroll').textContent.includes('"Say hello"')`);
    await press(button("Run in background"));
    await evaluate("window.samePage = true");
    await press(`[...document.querySelectorAll("nav a")].find((a) => a.checkVisibility() && a.textContent === "About" && a.getBoundingClientRect().width > 5)`);
    await until("location.pathname === '/about' && document.querySelector('.cv-shape')");
    expect(await evaluate("window.samePage")).toBe(true);
    await until(button("Build(ing| ready)"));
    await until(button("Build ready"), 30_000);
    await press(button("Build ready"));
    await press(button("Visit rendered page"));
    await until("location.pathname === '/rendered/about' && document.querySelector('main')?.checkVisibility()");
    // Clicks count as soon as the page is there. The bar is the same element from page to page, and its links go to the other rendered pages.
    await evaluate("document.querySelector('.r-bar').dataset.same = '1'");
    await press("document.querySelector('.r-bar-cta')");
    await until("location.pathname === '/rendered/contact' && document.querySelector('main h1')?.textContent === 'Say hello'");
    expect(await evaluate("document.querySelector('.r-bar').dataset.same")).toBe("1");
    expect(await evaluate("document.querySelector('.r-gate').checkVisibility()")).toBe(false);

    // Loading the page afresh hides the text until the edits are in, then shows it.
    await open("/rendered/contact");
    await until("document.querySelector('main h1')?.textContent === 'Say hello' && !document.documentElement.classList.contains('content-pending')");
    expect(await evaluate("document.querySelector('main h1').checkVisibility({ visibilityProperty: true })")).toBe(true);
    // Kept in this browser as it came from the API: what the visitor typed is put in when it is shown, never into the HTML.
    expect(await evaluate("Object.keys(localStorage).filter((k) => k.startsWith('prerita-site-page:')).length")).toBe(13);
    expect(await evaluate("localStorage['prerita-site-page:/rendered/contact'].includes('Say hello')")).toBe(false);
    expect(errors).toEqual([]);
  }, 60_000);

  test("code that a visitor types stays text, on the page and in the preview of a build", async () => {
    const attack = `"><img src=x onerror="top.hacked=1"><script>top.hacked=1</script>`;
    await open("/robots.txt");
    await evaluate(`localStorage.setItem("prerita-content-overrides", JSON.stringify({ "contact.title": ${JSON.stringify(attack)}, "contact.subtitle": ${JSON.stringify(attack)} }))`);
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1")`);
    await open("/rendered/contact");
    await until(`document.querySelector("main h1").textContent === ${JSON.stringify(attack)}`);
    await evaluate(`localStorage.removeItem("${BUILD_DONE_KEY}")`);
    await open("/rendered/contact");
    await evaluate("document.querySelector('.r-gate button').click()");
    // First as plain words, then in the finished page.
    for (const place of ["h1", "main h1"]) await until(`document.querySelector(".build-preview iframe")?.contentDocument?.querySelector(${JSON.stringify(place)})?.textContent === ${JSON.stringify(attack)}`, 25_000);
    expect(await evaluate("[window, document.querySelector('.build-preview iframe').contentWindow].some((w) => w.hacked) || !!document.querySelector('.build-preview iframe').contentDocument.querySelector('script, [onerror]')")).toBe(false);
    expect(await evaluate("document.querySelector('.build-preview iframe').getAttribute('sandbox')")).toBe("allow-same-origin");
  }, 60_000);

  test("a build that loses its connection says so, and what was there before stays", async () => {
    await open("/robots.txt");
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1")`);
    await open("/rendered/contact");
    const kept = "JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('prerita-site') || k.startsWith('prerita-build')).sort())";
    const before = await evaluate<string>(kept);
    expect(before).toContain("Get in touch");
    await openCanvas("/contact");
    await send("Network.enable");
    await send("Network.setBlockedURLs", { urls: ["*/artifacts/*"] });
    try {
      await evaluate(`(${button("^Build$")}).click()`);
      await until("document.querySelector('.build-status')?.dataset.status === 'stopped'", 25_000);
      expect(await evaluate("document.querySelector('.build-terminal-scroll').textContent")).toContain("Nothing was changed");
      expect(await evaluate<string>(kept)).toBe(before);
      await send("Network.setBlockedURLs", { urls: ["*/api/*"] });
      await evaluate("localStorage.removeItem('prerita-site')");
      await send("Page.navigate", { url: `${SITE}/rendered/contact` });
      await until("document.getElementById('built-page')?.textContent.includes('did not load')", 10_000);
    } finally {
      await send("Network.setBlockedURLs", { urls: [] });
    }
  }, 60_000);

  test("a new build in another tab gives an open page its new style, and never the old one under a new name", async () => {
    await open("/robots.txt");
    await evaluate(`localStorage.setItem("${BUILD_DONE_KEY}", "1"); localStorage.setItem("prerita-build-style", "blush")`);
    await open("/rendered/contact");
    const matches = (style: string) =>
      `document.documentElement.dataset.style === "${style}" && document.querySelector("#built-page main h1") && ((css) => css === localStorage["prerita-site-css"] && css.includes('[data-style="${style}"]'))(document.getElementById("built-style").textContent)`;
    await until(matches("blush"));
    // What this tab hears of it: the other one has replaced the site by then.
    await evaluate(`localStorage.removeItem("prerita-site"); localStorage.setItem("prerita-build-style", "night"); window.dispatchEvent(new StorageEvent("storage", { key: "prerita-build-style", newValue: "night" }))`);
    await until(matches("night"));
    expect(errors).toEqual([]);
  });

  test("the note draws the visitor's last build, and its text stands on the grid", async () => {
    await open("/robots.txt");
    const run = { id: "run_eAbc", style: "night", page: "home", took: 20000, at: "2026-01-01T00:00:00Z", requests: [{ path: "plan", at: 100, took: 40, bytes: 900 }, { path: "checks/1", at: 110, took: 60, bytes: 90 }], lines: [{ at: 0, kind: "say" }] };
    await evaluate(`localStorage.setItem("prerita-last-run", ${JSON.stringify(JSON.stringify(run))})`);
    for (const width of [1280, 390]) {
      await size(width, 800, false);
      await open("/api/v1/runs/run_eAbc");
      await until("document.querySelector('.n-id-text')?.textContent === 'run_eAbc' && document.querySelector('.n-lines')");
      expect(await evaluate("document.querySelector('.n-stage').dataset.styleShown")).toBe("night");
      expect(await evaluate("document.querySelector('.n-chart').previousElementSibling.textContent")).toContain("Fetching the 2 files took 0.1");
      // The baseline of the first line of every paragraph and heading.
      const off = `[...document.querySelectorAll(".n-section :is(h2, h3, .n-text, .n-hand, .n-end p)")].map((el) => { const s = document.createElement("span"); s.style.cssText = "display:inline-block;width:0;height:0"; el.prepend(s); const y = s.getBoundingClientRect().bottom - document.querySelector(".n-page").getBoundingClientRect().top; s.remove(); return Math.abs(y - Math.round(y / 8) * 8); }).filter((d) => d > 0.6).length`;
      await until(`${off} === 0`);
      expect(await evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")).toBe(0);
    }
    await key("g");
    await until("document.querySelector('.n-grid')");
    await evaluate(`[...document.querySelectorAll(".n-button")].find((b) => /Undo/.test(b.textContent)).click()`);
    await until("document.querySelector('.n-eye').matches('[data-undone]')");
    await size(1280, 800, false);
    expect(errors).toEqual([]);
  });

  test("the last build can be opened or cleared from the Build button", async () => {
    await open("/robots.txt");
    await evaluate("localStorage.setItem('prerita-build-done', '1')");
    await openCanvas("/about");
    const { x, y } = await center(button("^Build$"));
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await until("getComputedStyle(document.querySelector('.build-bubble')).opacity === '1'");
    expect(await evaluate("document.querySelector('.build-bubble a').pathname")).toBe("/rendered/about");
    const clear = await center(button("Clear it"));
    // Slowly, so the mouse crosses the space between the button and the bubble.
    for (let i = 1; i <= 10; i++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + ((clear.x - x) * i) / 10, y: y + ((clear.y - y) * i) / 10 });
    await drag([clear.x, clear.y]);
    await until("localStorage.getItem('prerita-build-done') === null && !document.querySelector('.build-bubble-last')");
    await open("/rendered/about");
    await until("document.querySelector('.r-gate').checkVisibility()");
    expect(errors).toEqual([]);
  });

  test("links, tools, drawing, erasing and typing make a sound, until sound is turned off", async () => {
    await openCanvas("/");
    await evaluate(`
      window.played = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        played.push({ loop: this.loop, state: this.context.state, at: args[1] });
        return start.apply(this, args);
      }`);
    const press = async (label: string) => {
      const { x, y } = await center(`[...document.querySelectorAll("button")].find((b) => b.checkVisibility() && new RegExp(${JSON.stringify(label)}, "i").test(b.ariaLabel || b.title))`);
      await drag([x, y]);
    };
    const loaded = () => requests.filter((url) => url.includes("/sounds/")).map((url) => url.split("/").pop());
    // Wait for the recording to arrive and be decoded.
    const ready = async (file: string) => {
      for (let i = 0; i < 60 && !loaded().includes(file); i++) await Bun.sleep(50);
      expect(loaded()).toContain(file);
      await Bun.sleep(400);
    };
    const count = () => evaluate<number>("played.length");
    // Nothing is downloaded before it is needed. The menu brings the desk sounds.
    expect(loaded()).toEqual([]);
    const meta = await center(`[...document.querySelectorAll("nav button")].find((b) => b.checkVisibility() && /Meta/.test(b.textContent))`);
    await drag([meta.x, meta.y]);
    await until(`document.querySelector('nav a[href="/meta/typography"]')`);
    await ready("desk.mp3");
    expect(loaded()).toEqual(["desk.mp3"]);
    let before = await count();
    await drag([meta.x, meta.y]);
    await until(`played.length === ${before + 1}`);

    await press("^draw");
    await until(`played.length === ${before + 2}`);
    // Picking a pencil is not the sound of a menu.
    expect(await evaluate("Math.abs(played.at(-1).at - played.at(-2).at) > 0.05")).toBe(true);
    await ready("chalk.mp3");
    await drag([900, 420], [920, 440], [950, 430]);
    await until(`played.length === ${before + 3}`);
    expect(await evaluate("played.at(-1).loop && played.at(-1).state")).toBe("running");

    await press("^eraser");
    await ready("eraser.mp3");
    await drag([1000, 600], [1020, 610]);
    await until(`played.length === ${before + 5}`);

    await press("^text");
    await ready("keyboard.mp3");
    await drag([900, 480]);
    await until("document.activeElement.tagName === 'TEXTAREA'");
    before = await count();
    // Down and up.
    await key("h");
    await until(`played.length === ${before + 2}`);

    await press("sound|mute");
    await until("localStorage.getItem('sounds-enabled') === 'false'");
    await press("^draw");
    await drag([900, 520], [920, 540], [950, 530]);
    await Bun.sleep(300);
    // Only the switch itself.
    expect(await count()).toBe(before + 3);
    expect(errors).toEqual([]);
  });

  test("a click on a card in browse opens its case study", async () => {
    await openCanvas("/work");
    const { x, y } = await center(CARD);
    await drag([x, y]);
    await until("location.pathname.startsWith('/work/')");
  });

  test("a stroke and typed text are black, use the site's font and survive a reload", async () => {
    await openCanvas("/contact");
    await key("d");
    await drag([1000, 300], [1020, 310], [1050, 300], [1090, 310]);
    await key("t");
    await drag([1000, 450]);
    expect(await until<string>("(() => { const t = document.querySelector('.qd-text-edit'); return t && getComputedStyle(t).fontFamily; })()")).toContain("Loranthus");
    await send("Input.insertText", { text: "typed note" });
    await key("Escape");
    const expected = [{ type: "draw", color: "black" }, { type: "text", color: "black", text: "typed note" }];
    await until(`(${SAVED}).some((r) => r.text === "typed note")`);
    expect(await evaluate<unknown[]>(SAVED)).toEqual(expected);
    await openCanvas("/contact");
    expect(await evaluate<unknown[]>(SAVED)).toEqual(expected);
    expect(errors).toEqual([]);
  });

  describe("Prerita's cursor", () => {
    const HERS = "[...document.querySelectorAll('.pc-cursor')].find((c) => /Prerita/.test(c.textContent))";
    const press = async (element: string) => {
      const { x, y } = await center(element);
      await drag([x, y]);
    };
    beforeEach(() => evaluate(`localStorage.removeItem("${HIDDEN_KEY}")`));

    test("comes in, works on the headline without changing the saved canvas, and names the visitor", async () => {
      await openCanvas("/");
      const saved = "JSON.stringify(JSON.parse(localStorage['prerita-wip-landing-v10'] ?? 'null')?.document)";
      const before = await until<string>(`(${saved}) !== undefined && ${saved}`);
      await until(HERS, 15_000);
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 600, y: 700 });
      await until("document.querySelector('.pc-you').dataset.shown === 'true'");
      await until("document.querySelector('.pc-focus')", 12_000);
      const text = "[...document.querySelectorAll('.cv-shape')].find((s) => /Product Designer/.test(s.textContent)).textContent";
      const original = await evaluate<string>(text);
      await until(`${text} !== ${JSON.stringify(original)}`, 8_000);
      await Bun.sleep(1_000);
      expect(await evaluate<string>(saved)).toBe(before);
      // She is typing, but the visitor has not pressed anything yet: no sound, and none downloaded.
      expect(requests.filter((url) => url.includes("/sounds/"))).toEqual([]);
      expect(errors).toEqual([]);
    });

    test("the visitor can send her away, also for the next page, and invite her back", async () => {
      await openCanvas("/about");
      await until(HERS, 15_000);
      await press("document.querySelector('.pc-face')");
      await until(button("Send her away"));
      await press(button("Send her away"));
      await until(`!(${HERS})`);
      await openCanvas("/contact");
      await Bun.sleep(6_000);
      expect(await evaluate(`!(${HERS})`)).toBe(true);
      await press("document.querySelector('.pc-face')");
      await press(button("Invite her back"));
      await until(HERS, 15_000);
      expect(errors).toEqual([]);
    });

    test("does not come to the meta pages, or when less motion is asked for", async () => {
      await openCanvas("/meta/typography");
      expect(await evaluate("!document.querySelector('.pc-face')")).toBe(true);
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      try {
        await openCanvas("/");
        await Bun.sleep(6_000);
        expect(await evaluate(`!(${HERS}) && !document.querySelector('.pc-face')`)).toBe(true);
      } finally {
        await send("Emulation.setEmulatedMedia", { features: [] });
      }
    });

    test("plays tic tac toe: what the visitor draws is read, and none of it is on the canvas", async () => {
      await openCanvas("/contact");
      await press("document.querySelector('.pc-face')");
      await press(button("Play tic tac toe"));
      await until("document.querySelector('.pc-squares button[aria-disabled=false]')", 25_000);
      const shapes = await evaluate<number>("document.querySelectorAll('.cv-shape').length");
      const { x, y } = await center("document.querySelectorAll('.pc-squares button')[4]");
      await drag([x - 18, y - 18], [x + 18, y + 18]);
      await drag([x + 18, y - 18], [x - 18, y + 18]);
      await until("/: X$/.test(document.querySelectorAll('.pc-squares button')[4].ariaLabel)", 8_000);
      // Her answer.
      await until("[...document.querySelectorAll('.pc-squares button')].some((b) => /: O$/.test(b.ariaLabel))", 12_000);
      expect(await evaluate("document.querySelectorAll('.cv-shape').length")).toBe(shapes);
      await press(button("Stop playing"));
      await until("!document.querySelector('.pc-board') && !document.querySelector('.pc-marks path')");
      expect(errors).toEqual([]);
    });

    test("plays dots and boxes: a line between two dots is read, and she draws one back", async () => {
      await openCanvas("/about");
      await press("document.querySelector('.pc-face')");
      await press(button("Play dots and boxes"));
      await until("document.querySelector('.pc-squares button[aria-disabled=false]')", 25_000);
      const taken = "[...document.querySelectorAll('.pc-squares button')].map((b) => b.ariaLabel.split(': ')[1]).filter((s) => s !== 'free').join()";
      const { x, y } = await center("document.querySelectorAll('.pc-squares button')[4]");
      await drag([x - 34, y - 2], [x, y + 2], [x + 34, y - 1]);
      await until("/: yours$/.test(document.querySelectorAll('.pc-squares button')[4].ariaLabel)", 8_000);
      await until(`${taken}.includes("Prerita")`, 12_000);
      await press("document.querySelector('.pc-face')");
      await press(button("Send her away"));
      await until("!document.querySelector('.pc-board') && !document.querySelector('.pc-cursor')");
      expect(errors).toEqual([]);
    });

    test("answers when the visitor erases what she is working on", async () => {
      await openCanvas("/");
      await until("document.querySelector('.pc-focus')", 25_000);
      const headline = "[...document.querySelectorAll('.cv-shape')].find((s) => /Product Designer/.test(s.textContent))";
      const { x, y } = await evaluate<{ x: number; y: number }>(`(() => { const r = (${headline}).getBoundingClientRect(); return { x: r.x + 60, y: r.y + 12 }; })()`);
      await key("e");
      await drag([x, y], [x + 8, y]);
      await until(`!(${headline}) || !document.querySelector('.pc-focus')`);
      await until("document.querySelector('.pc-cursor .pc-bubble')?.textContent.length > 5", 12_000);
      expect(errors).toEqual([]);
    });

    test("counts a visit once, from page to page", async () => {
      await openCanvas("/about");
      await openCanvas("/contact");
      expect(await until(`JSON.parse(localStorage["${MEMORY_KEY}"]).visits`)).toBe(1);
    });
  });

  describe("on a touch screen", () => {
    beforeEach(() => size(390, 844, true));

    test("a tap on a card in browse opens its case study", async () => {
      await openCanvas("/work");
      await tap(await center(CARD));
      await until("location.pathname.startsWith('/work/')");
    });

    test("the page sits in the middle of the window frame on every phone width, and after Reset", async () => {
      const margins = `(() => {
        const [card, frame] = [${CARD}, document.querySelector("footer").parentElement].map((e) => e.getBoundingClientRect());
        return [card.left - frame.left, frame.right - card.right];
      })()`;
      for (const width of [320, 360, 390, 430]) {
        await size(width, 844, true);
        await openCanvas("/work");
        const [left, right] = await evaluate<number[]>(margins);
        expect(Math.abs(left - right)).toBeLessThan(2);
        expect(left).toBeGreaterThan(0);
      }
      const before = await evaluate<number[]>(margins);
      await tap(await center(`[...document.querySelectorAll("button")].find((b) => b.checkVisibility() && /reset/i.test(b.ariaLabel || b.title || b.textContent))`));
      await until(CARD);
      expect(await evaluate<number[]>(margins)).toEqual(before);
    });

    test("Prerita's cursor comes, stays on the canvas, and a tap on it is a high five", async () => {
      await evaluate(`localStorage.removeItem("${HIDDEN_KEY}")`);
      await openCanvas("/");
      const name = "document.querySelector('.pc-cursor b')";
      await until(name, 15_000);
      // She moves: tap again if she was just gone.
      for (let i = 0; i < 12 && !(await evaluate("/high five|yes!|teamwork/.test(document.querySelector('.pc-bubble')?.textContent)")); i++) {
        await tap(await center(name));
        await Bun.sleep(1_000);
      }
      await until("/high five|yes!|teamwork/.test(document.querySelector('.pc-bubble')?.textContent)", 8_000);
      expect(await evaluate("location.pathname")).toBe("/");
      expect(await evaluate("(() => { const r = document.querySelector('.pc-tag').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })()")).toBe(true);
      expect(errors).toEqual([]);
    });

    test("a double tap edits text in select", async () => {
      await openCanvas("/contact");
      const text = await center("document.querySelector('.cv-shape[data-shape-type=\"annotation\"]')");
      await key("v");
      await tap(text);
      await tap(text);
      await until("document.querySelector('.cv-shape[data-editing]')");
    });

    test("once there is a build, a tap on Build offers to build again, open it or clear it", async () => {
      await open("/robots.txt");
      await evaluate("localStorage.setItem('prerita-build-done', '1')");
      await openCanvas("/about");
      await tap(await center(button("^Build$")));
      await until(button("Clear last build"));
      expect(await evaluate("document.querySelector('.build-menu a').pathname")).toBe("/rendered/about");
      await tap({ x: 60, y: 700 });
      await until("!document.querySelector('.build-menu')");
      await tap(await center(button("^Build$")));
      await tap(await center(button("Clear last build")));
      await until("localStorage.getItem('prerita-build-done') === null && !document.querySelector('.build-menu')");
      // Nothing to choose from now, so a tap builds.
      await tap(await center(button("^Build$")));
      await until(button("Stop build"));
      expect(errors).toEqual([]);
    });

    test("a tap on the canvas closes the Meta menu", async () => {
      await openCanvas("/");
      const link = "document.querySelector('a[href=\"/meta/typography\"]')";
      await tap(await center("[...document.querySelectorAll('nav button')].find((b) => /meta/i.test(b.textContent))"));
      await until(link);
      await tap({ x: 60, y: 700 });
      await until(`!${link}`);
    });
  });
});
