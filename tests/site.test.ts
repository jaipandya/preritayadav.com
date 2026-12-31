/**
 * What the built site serves over HTTP: status codes, page HTML for crawlers, SEO tags, .md copies and headers.
 * Only looks at responses, so it holds for any framework or host. Skipped unless SITE_URL points at a running build:
 *
 *   bun run build && bun run preview
 *   SITE_URL=http://localhost:4330 bun test tests/site.test.ts
 */
import { describe, expect, test } from "bun:test";
import { aboutTitle } from "../lib/aboutContent";
import { contactTitle } from "../lib/contactContent";
import { VARIANTS, newRunId, stylesheetOf } from "../lib/builtSite/routes";
import { workItems } from "../lib/workData";

const SITE = process.env.SITE_URL?.replace(/\/$/, "");
const LIVE = "https://preritayadav.com";

const get = (path: string, headers: Record<string, string> = {}) =>
  fetch(`${SITE}${path}`, { headers, redirect: "manual" });

async function html(path: string) {
  const res = await get(path);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toContain("text/html");
  return res.text();
}

const attr = (tag: string | undefined, name: string) => tag?.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const canonical = (page: string) => attr(page.match(/<link[^>]*rel="canonical"[^>]*>/)?.[0], "href")?.replace(/\/$/, "");
const meta = (page: string, key: string) =>
  attr(page.match(new RegExp(`<meta[^>]*(?:name|property)="${key}"[^>]*>`))?.[0], "content");
const decode = (s: string) =>
  s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const h1s = (page: string) => [...page.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, "")));

/** Every `@type` in the page's JSON-LD. Throws if a block is not valid JSON. */
function jsonLdTypes(page: string) {
  const types: string[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) {
        if (k === "@type") types.push(String(v));
        else walk(v);
      }
    }
  };
  for (const m of page.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) walk(JSON.parse(m[1]));
  return types;
}

describe.skipIf(!SITE)("built site", () => {
  const pages: Array<{ path: string; h1?: string; jsonLd: string[] }> = [
    { path: "/", jsonLd: ["Person"] },
    { path: "/work", jsonLd: ["Person", "ItemList"] },
    { path: "/about", h1: aboutTitle, jsonLd: ["Person", "ProfilePage"] },
    { path: "/contact", h1: contactTitle, jsonLd: ["Person"] },
    ...workItems.map((w) => ({ path: `/work/${w.slug}`, h1: w.title, jsonLd: ["Person", "CreativeWork", "BreadcrumbList"] })),
  ];

  test.each(pages)("$path is indexable, with its canonical, heading, share image and JSON-LD", async ({ path, h1, jsonLd }) => {
    const page = await html(path);
    expect(canonical(page)).toBe(`${LIVE}${path === "/" ? "" : path}`);
    expect(meta(page, "robots") ?? "").not.toContain("noindex");
    expect(meta(page, "description")).toBeTruthy();
    expect(h1s(page)).toHaveLength(1);
    if (h1) expect(h1s(page)[0]).toBe(h1);
    expect(jsonLdTypes(page)).toEqual(expect.arrayContaining(jsonLd));

    const image = new URL(meta(page, "og:image")!);
    expect(image.origin).toBe(LIVE);
    const res = await get(image.pathname + image.search);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
  });

  test("has icons for browser tabs and home screens", async () => {
    const page = await html("/");
    const manifest = await (await get("/site.webmanifest")).json();
    const files = [...["/favicon.ico", "/icon.svg", "/apple-touch-icon.png", "/site.webmanifest"].filter((f) => page.includes(`href="${f}"`)), ...manifest.icons.map((i: { src: string }) => i.src)];
    expect(files).toHaveLength(7);
    for (const file of files) expect((await get(file)).status).toBe(200);
  });

  test.each(["/rendered", "/rendered/work", "/rendered/about", "/rendered/contact", ...workItems.map((w) => `/rendered/work/${w.slug}`)])(
    "%s is served but kept out of search",
    async (path) => {
      const page = await html(path);
      expect(meta(page, "robots")).toBe("noindex, follow");
      expect(canonical(page)).toBeUndefined();
      // The page is made by a build. Until then there is only the shell.
      expect(page).toContain('id="built-page"');
      expect(page).not.toContain('id="main"');
    }
  );

  test.each(["/blog/design-thinking", "/blog/ux-research", "/meta/typography", "/meta/ui-components"])("%s is served but kept out of search", async (path) => {
    expect(meta(await html(path), "robots")).toContain("noindex");
  });

  test.each(["/about", "/contact", "/work", ...workItems.map((w) => `/work/${w.slug}`)])(
    "%s.md serves the plain text copy, noindex",
    async (path) => {
      const res = await get(`${path}.md`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
      expect(res.headers.get("x-robots-tag")).toContain("noindex");
      expect(await res.text()).toBe(await (await get(`/md${path}`)).text());
    }
  );

  test.each(["/nope", "/work/nope", "/blog/nope", "/rendered/work/nope", "/work/nope.md", "/md/nope"])("%s is a real 404", async (path) => {
    expect((await get(path)).status).toBe(404);
  });

  test("the sitemap lists the public pages and no archived case study, and robots.txt points to it", async () => {
    const xml = await (await get("/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/\/$/, ""));
    const expected = ["", "/work", "/about", "/contact", ...workItems.filter((w) => !w.archived).map((w) => `/work/${w.slug}`)];
    expect(urls.sort()).toEqual(expected.map((p) => LIVE + p).sort());
    expect(await (await get("/robots.txt")).text()).toContain(`Sitemap: ${LIVE}/sitemap.xml`);
  });

  test("case study screenshots in the sitemap exist", async () => {
    const xml = await (await get("/sitemap.xml")).text();
    const images = [...xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(images.length).toBeGreaterThan(0);
    const statuses = await Promise.all(images.map(async (p) => `${(await get(p)).status} ${p}`));
    expect(statuses.filter((s) => !s.startsWith("200"))).toEqual([]);
  });

  test("the pages meant for search engines carry no noindex header", async () => {
    for (const path of ["/", "/work", "/about"]) expect((await get(path)).headers.get("x-robots-tag")).toBeNull();
  });

  test("addresses from the previous host still work", async () => {
    const image = await get("/work/bird-tab/opengraph-image");
    expect([image.status, image.headers.get("location")]).toEqual([301, "/work/bird-tab/opengraph-image.png"]);
    expect(await (await get("/md")).text()).toBe(await (await get("/index.md")).text());
    expect((await get("/about/")).headers.get("location")).toBe("/about");
  });

  test("every response has the security headers", async () => {
    for (const path of ["/", "/rendered/about", "/about.md", "/nope"]) {
      const { headers } = await get(path);
      expect(headers.get("strict-transport-security")).toBe("max-age=31536000");
      expect(headers.get("x-content-type-options")).toBe("nosniff");
      expect(headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    }
  });

  test("files with a content hash in their name are cached for good", async () => {
    const asset = (await html("/")).match(/\/_astro\/[^"' ]+\.(?:js|css)/)![0];
    expect((await get(asset)).headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect((await get("/")).headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
  });

  const run = (path: string, id = newRunId({ style: "night", mistake: "contrast" })) => `/api/v1/runs/${id}/${path}`;

  test("every run has its own addresses, in every style, and nobody keeps or indexes them", async () => {
    await Promise.all(Object.values(VARIANTS).map(async (variant) => {
      const id = newRunId(variant);
      const plan = await get(run("plan", id));
      expect([plan.status, plan.headers.get("content-type"), plan.headers.get("cache-control")]).toEqual([200, "application/json", "no-store"]);
      expect(plan.headers.get("x-robots-tag")).toContain("noindex");
      expect(plan.headers.get("x-content-type-options")).toBe("nosniff");
      expect((await plan.json()).style).toBe(variant.style);
      const css = await get(run(stylesheetOf(id), id));
      expect([css.status, css.headers.get("content-type")?.split(";")[0]]).toEqual([200, "text/css"]);
      for (const path of ["context/home", "artifacts/pages/about", "artifacts/pages/home/sections/hero", "checks/1", "patches/1", "checks/2"]) expect((await get(run(path, id))).status).toBe(200);
    }));
  });

  test("the API only reads, stays inside its folder and never leads to another site", async () => {
    for (const method of ["POST", "PUT", "DELETE"]) expect((await fetch(SITE + run("plan"), { method })).status).toBe(405);
    for (const path of ["nope", "../../../../_headers", "..%2f..%2f..%2f..%2f_headers", "artifacts/%2e%2e/%2e%2e/_redirects", "/evil.example", "artifacts/https://evil.example/"]) {
      const res = await get(run(path));
      // An address that ends up at a run shows the note, like any run does. Never a file.
      if (res.status === 200) expect([path, h1s(await res.text())]).toEqual([path, ["You looked."]]);
      const to = res.headers.get("location");
      if (to) expect(new URL(to, SITE).origin).toBe(new URL(SITE!).origin);
    }
    expect((await get(run("plan", "run_ZZZZ"))).status).toBe(404);
  });

  test("the note is there for who looks, and only for them", async () => {
    const [page, opened] = await Promise.all([html("/api"), html("/api/v1/runs/run_kAbc")]);
    expect(h1s(page)).toEqual(["You looked."]);
    expect(h1s(opened)).toEqual(["You looked."]);
    expect(meta(page, "robots")).toContain("noindex");
    expect(await (await get("/sitemap.xml")).text()).not.toContain("/api");
  });

  test("every image a page asks for exists, in every size", async () => {
    const found = new Set<string>();
    for (const { html: page } of await Promise.all(["home", "about", "work", ...workItems.map((w) => `work/${w.slug}`)].map(async (id) => (await get(run(`artifacts/pages/${id}`))).json() as Promise<{ html: string }>))) {
      for (const m of page.matchAll(/<img[^>]*>/g)) {
        found.add(attr(m[0], "src")!);
        for (const candidate of (m[0].match(/srcset="([^"]*)"/i)?.[1] ?? "").split(", ").filter(Boolean)) found.add(candidate.split(" ")[0]);
      }
    }
    expect(found.size).toBeGreaterThan(100);
    const statuses = await Promise.all([...found].map(async (p) => `${(await get(p)).status} ${p}`));
    expect(statuses.filter((s) => !s.startsWith("200"))).toEqual([]);
  }, 30_000);
});
