/** The sounds of drawing, erasing and typing. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { existsSync, statSync } from "node:fs";
import { DESK, DESK_FILE, KEYBOARD_FILE, KEY_SOUNDS, PRESSES, RELEASES, RUBS, rubbing } from "../lib/recordings";

describe("recordings", () => {
  test("every file is there, and small", () => {
    for (const file of [DESK_FILE, KEYBOARD_FILE, RUBS.chalk.file, RUBS.eraser.file]) {
      expect(existsSync(`public${file}`)).toBe(true);
      expect(statSync(`public${file}`).size).toBeLessThan(80_000);
    }
  });

  test("every key has its own sound, and the space bar is the deepest", () => {
    const all = [...KEY_SOUNDS.values()];
    expect(new Set(all.map((k) => `${k.press} ${k.rate}`)).size).toBe(all.length);
    for (const k of all) {
      expect(PRESSES[k.press]).toBeNumber();
      expect(RELEASES[k.release]).toBeNumber();
      expect(k.rate).toBeWithin(0.75, 1.2);
    }
    expect(KEY_SOUNDS.get("Space")!.rate).toBe(Math.min(...all.map((k) => k.rate)));
  });

  test("rubbing follows the hand, and fast scribbling stays soft", () => {
    for (const kind of ["chalk", "eraser"] as const) {
      expect(rubbing(kind, 0).gain).toBe(0);
      expect(rubbing(kind, 1.2).gain).toBeGreaterThan(rubbing(kind, 0.15).gain);
      expect(rubbing(kind, 1.2).cutoff).toBeGreaterThan(rubbing(kind, 0.15).cutoff);
      expect(rubbing(kind, 1, 1).gain).toBeGreaterThan(rubbing(kind, 1, 0.2).gain);
      expect(rubbing(kind, 5).gain).toBeLessThan(rubbing(kind, 1.2).gain);
      expect(rubbing(kind, 50).cutoff).toBeLessThan(RUBS[kind].bright * 1.1);
    }
  });

  test("the desk sounds are short, and none overlap in the file", () => {
    const takes = Object.values(DESK).flatMap((s) => s.takes).sort((a, b) => a[0] - b[0]);
    for (const [i, [start, seconds]] of takes.entries()) {
      expect(seconds).toBeWithin(0.02, 0.7);
      if (i > 0) expect(start).toBeGreaterThan(takes[i - 1][0] + takes[i - 1][1]);
    }
  });
});
