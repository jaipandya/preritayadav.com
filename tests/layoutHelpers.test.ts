/** Where a page opens, and how it stays in the middle when the window changes. Run with `bun test`. */
import { afterEach, describe, expect, test } from "bun:test";
import type { Camera, Editor } from "@/lib/canvas";
import { CANVAS_W, keepCentered, restoreCamera } from "../lib/layoutHelpers";

const real = { window: globalThis.window, ResizeObserver: globalThis.ResizeObserver };
afterEach(() => void Object.assign(globalThis, real));

/** An editor in a window `inner` wide. The canvas has a margin around it, as on the site. */
function open(inner: number, camera: Camera = { x: 0, y: 0, z: 1 }) {
  let resized = () => {};
  const canvas = () => Math.min(838, inner - 66);
  Object.assign(globalThis, {
    window: { get innerWidth() { return inner; } },
    ResizeObserver: class { constructor(done: () => void) { resized = done; } observe() {} disconnect() {} },
  });
  const editor = {
    getViewportScreenBounds: () => ({ width: canvas() }),
    getCamera: () => ({ ...camera }),
    setCamera: (c: Camera) => { camera = c; },
    getContainer: () => null,
  } as unknown as Editor;
  return {
    editor,
    camera: () => camera,
    /** How far the middle of the page is from the middle of the canvas, in pixels. */
    off: () => Math.round((camera.x + CANVAS_W / 2) * camera.z - canvas() / 2),
    resize: (to: number) => { inner = to; resized(); },
  };
}

describe("a saved view", () => {
  test("is kept in a window of the same width", () => {
    const page = open(1440, { x: 30, y: -400, z: 1.2 });
    restoreCamera(page.editor, 838);
    expect(page.camera()).toEqual({ x: 30, y: -400, z: 1.2 });
  });

  test("from another width, or from before the width was saved, goes back to the middle at the same height", () => {
    for (const saved of [324, null]) {
      const page = open(1440, { x: 44, y: -400, z: 0.5 });
      restoreCamera(page.editor, saved);
      expect(page.off()).toBe(0);
      expect(page.camera()).toMatchObject({ y: -400, z: 1 });
    }
  });
});

describe("a window that changes width", () => {
  test("keeps the page in the middle, and zooms out for a phone width", () => {
    const page = open(1440);
    restoreCamera(page.editor, null);
    keepCentered(page.editor);
    for (const [width, z] of [[860, 1], [600, 0.5], [390, 0.5], [320, 254 / CANVAS_W], [1440, 1]]) {
      page.resize(width);
      expect([width, page.off(), page.camera().z]).toEqual([width, 0, z]);
    }
  });

  test("keeps the zoom and place a visitor chose", () => {
    const page = open(1440, { x: 100, y: -50, z: 2 });
    keepCentered(page.editor);
    const before = page.off();
    page.resize(600);
    expect(page.camera()).toMatchObject({ y: -50, z: 2 });
    expect(page.off()).toBe(before);
  });
});
