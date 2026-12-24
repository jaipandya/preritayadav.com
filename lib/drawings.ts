/**
 * The pencil drawings on the sketch site, in public/drawings. They are see-through, so they work on any paper.
 * To replace one or add one: `bun scripts/prepare-drawing.ts <file> <name>`, with a name from this list.
 */
export const DRAWINGS = [
  // Prerita: at the top of the home page, and in the corner.
  "desk", "face",
  // Projects, named after `illustrationType` in lib/workData.ts.
  "fitpass", "abhiloans", "ema", "epic", "portfolio", "superteacher", "zkagi", "toppr", "birdtab",
  // Outside work, named after `illustration` in lib/landingContent.ts.
  "travel", "mentoring", "tinkering",
  // The about page.
  "bank", "road", "sketchbook",
] as const;

export type DrawingName = (typeof DRAWINGS)[number];

export const isDrawing = (name: string): name is DrawingName => (DRAWINGS as readonly string[]).includes(name);

export const drawingSrc = (name: DrawingName) => `/drawings/${name}.webp`;

/** Drawings by the `scene` of an illustration shape. Pages that visitors have changed are saved with these names, so keep them. */
export const SCENES: Record<string, DrawingName> = {
  "girl-laptop": "desk",
  bank: "bank",
  travel: "road",
  design: "sketchbook",
  mentoring: "mentoring",
  tinkering: "tinkering",
};
