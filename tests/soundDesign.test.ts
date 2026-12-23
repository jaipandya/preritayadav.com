/** The computed interface sounds, measured. Run with `bun test`. */
import { describe, expect, test } from "bun:test";
import { SOUND_DESIGNS, renderSound, type SoundType } from "../lib/soundDesign";

const RATE = 48_000;
const types = Object.keys(SOUND_DESIGNS) as SoundType[];

/** Share of the energy between two frequencies. */
function share(samples: Float32Array, from: number, to: number) {
  let inside = 0, all = 0;
  for (let hz = 40; hz < 12_000; hz *= 1.03) {
    let re = 0, im = 0;
    for (let i = 0; i < samples.length; i++) {
      re += samples[i] * Math.cos((2 * Math.PI * hz * i) / RATE);
      im += samples[i] * Math.sin((2 * Math.PI * hz * i) / RATE);
    }
    const energy = (re * re + im * im) * hz;
    all += energy;
    if (hz >= from && hz <= to) inside += energy;
  }
  return inside / all;
}

describe("interface sounds", () => {
  test.each(types)("%s is short, quiet, free of clicks and audible on small speakers", (type) => {
    for (const rate of [44_100, RATE]) {
      const [left, right] = renderSound(type, rate);
      for (const channel of [left, right]) {
        expect(channel.every(Number.isFinite)).toBe(true);
        // Starts and ends at silence.
        expect(Math.abs(channel[0])).toBeLessThan(0.001);
        expect(Math.abs(channel.at(-1)!)).toBeLessThan(0.0001);
      }
      const peak = Math.max(...[...left, ...right].map(Math.abs));
      expect(peak).toBeCloseTo(SOUND_DESIGNS[type].peak, 3);
      expect(peak).toBeLessThanOrEqual(0.2);
      expect(left.length / rate).toBeLessThan(0.65);
    }
    expect(share(renderSound(type, RATE)[0], 280, 10_000)).toBeGreaterThan(0.9);
  });

  test("sounds that repeat quickly have different takes, and the same ones on every visit", () => {
    for (const type of ["type", "draw", "erase"] as const) {
      expect(SOUND_DESIGNS[type].takes).toBeGreaterThan(3);
      expect(renderSound(type, RATE, 1)[0]).not.toEqual(renderSound(type, RATE, 2)[0]);
      expect(renderSound(type, RATE, 1)[0]).toEqual(renderSound(type, RATE, 1)[0]);
    }
  });
});
