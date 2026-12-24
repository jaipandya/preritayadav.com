/** Every drawing a page asks for exists. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { illustrations } from "../lib/aboutContent";
import { DRAWINGS, drawingSrc, isDrawing, SCENES } from "../lib/drawings";
import imageSizes from "../lib/imageSizes.json";
import { outsideWork } from "../lib/landingContent";
import { workItems } from "../lib/workData";

describe("drawings", () => {
  test("every name has a file with resized copies, and no file is left over", () => {
    for (const name of DRAWINGS) {
      expect(existsSync(`public${drawingSrc(name)}`)).toBe(true);
      expect(imageSizes).toHaveProperty([drawingSrc(name)]);
    }
    expect(readdirSync("public/drawings").filter((f) => !f.startsWith("."))).toHaveLength(DRAWINGS.length);
  });

  test("every project, outside work item and scene has a drawing", () => {
    for (const item of workItems) expect([item.slug, isDrawing(item.illustrationType)]).toEqual([item.slug, true]);
    for (const item of outsideWork.items) expect([item.title, isDrawing(item.illustration)]).toEqual([item.title, true]);
    for (const { scene } of illustrations) expect(Object.keys(SCENES)).toContain(scene);
  });
});
