import type { StyleId } from "./builtStyles";

/**
 * The note for whoever looks behind the build (src/pages/api.astro). The answers of the API end with a line that leads here,
 * and so does the stylesheet. Prerita is speaking, so she decides what it says. Numbers are never typed in here: they are
 * counted or measured (`{name}` is filled in by the page).
 */

/** The last line of every answer, and a header (public/_headers). */
export const headerNote = "You looked. preritayadav.com/api";

const comment = (text: string) => `/*\n  ${text}\n\n  You read to the end of a stylesheet. There is a note for you: preritayadav.com/api\n  Prerita\n*/\n`;

/** At the end of the stylesheet a build writes: one choice in it that is easy to miss. */
export const styleNotes: Record<StyleId, string> = {
  quiet: comment("One column, 540px. Long enough for a sentence, short enough to find the next line without looking for it."),
  soft: comment("The rows inside the grey card have a 24px corner, and the card has 36. The 12px between them is the difference, so the curves run side by side."),
  editorial: comment("The large titles start 0.045em to the left. The letter lines up with the text below it, and the empty space around the letter does not."),
  blocks: comment("The headline is sized by its longest word, so it fills a phone without ever cutting a word in two."),
  night: comment("The page is not black, it is plum. Black next to white makes thin letters shimmer, and this does not."),
  blush: comment("Two inks, and nothing in between. The paintings are mapped to the same two, and the screenshots are left alone because they are the work."),
};

export const noteMeta = { title: "You looked", description: "A note for the people who open the network tab." };

/** The headline is set the way each style sets its own (`.r-display` in its stylesheet, `bun test` compares them). */
export type Specimen = {
  name: string;
  weight: number;
  stretch?: string;
  tracking: number;
  /** Width of the headline, and of its second word, at a size of 1px. The size that fills the page follows from it. */
  wide: [all: number, word: number];
};
export const specimens: Record<StyleId, Specimen> = {
  quiet: { name: "Quiet", weight: 700, tracking: -0.035, wide: [5.18, 3.509] },
  soft: { name: "Soft", weight: 600, tracking: -0.055, wide: [4.887, 3.283] },
  editorial: { name: "Editorial", weight: 300, tracking: -0.05, wide: [4.517, 2.972] },
  blocks: { name: "Blocks", weight: 900, stretch: "125%", tracking: -0.05, wide: [6.828, 4.574] },
  night: { name: "Night", weight: 400, tracking: -0.055, wide: [4.685, 3.098] },
  blush: { name: "Blush", weight: 400, tracking: -0.035, wide: [5.173, 3.42] },
};

export const note = {
  headline: "You looked.",
  lead: "Most people watch the build and move on. You wanted to know how it was made, and that is my favourite kind of visitor.",
  yours: "This is the style you built last.",
  chooser: "Set the headline in",
  lines: {
    cap: "cap height, {n}",
    x: "x height, {n}",
    base: "baseline",
    over: "the round letters dip {n} below the line, or they would look too small",
    left: "moved {n} to the left, so the Y touches the margin and not the empty space around it",
    right: "moved {n} to the right, because this Y leans out over the margin",
  },

  truth: {
    title: "There is no agent",
    text: [
      "No model was asked anything. The build you watched is a play. Its lines were written before you came, the API is a folder of small files, and the mistake it finds was put there for it to find.",
      "The design is real. Six stylesheets dress the same HTML, an idea from CSS Zen Garden. The words stay the same in every one of them, and so does anything you changed on the sketch.",
      "The rest of this page is about small things in that design, the kind you feel before you see them.",
    ],
  },

  build: {
    title: "Your last build, drawn to scale",
    summary: "It took {total} seconds. Fetching the {files} files took {network} of them. The rest is acting.",
    said: "What it said",
    asked: "What it asked for",
    together: "The same files, end to end",
    hint: "Point at a line to see what it was.",
    table: "Read it as a table",
    columns: ["File", "Asked after", "Took", "Size"],
    letter: "This one picks the style and the mistake.",
    rest: "These do nothing, but an ID should look like one.",
    empty: "Nothing to draw yet. Build the site once, and this will be your own build, line by line.",
    start: "Go to the sketch",
  },

  eye: {
    title: "Four corrections you can feel",
    intro: "A layout can be exact and still look wrong. In these four places the numbers have to give in until it looks right.",
    undone: "as the computer sets it",
    undo: "Undo the corrections",
    redo: "Put them back",
    edge: {
      title: "Edges",
      sample: ["Hello", "A letter has some empty space on each side, and it grows with the letter."],
      text: "Large type starts a little to the right of the text under it, although both begin at the same place. So it moves back until the letters line up.",
      measure: "{n} to the left",
    },
    spacing: {
      title: "Spacing",
      sample: "Tighter",
      text: "Letters that sit well in a paragraph drift apart when they are this large. The bigger the type, the closer it is set.",
      measure: "{n} closer, over the whole word",
    },
    corners: {
      title: "Corners",
      text: "A corner inside another one needs a smaller curve. Take the space between them off the outer one, and the two run side by side.",
      measure: "36 outside, 12 between, 24 inside",
      wrong: "36 outside, and 36 inside",
    },
    ends: {
      title: "Line ends",
      text: "One word alone on the last line makes a headline look unfinished. Here the lines share the words.",
      measure: "last line {n} of the longest",
    },
  },

  colour: {
    title: "Six colours that are almost right",
    intro: "Every style has one colour that is a little too weak, for the agent to catch. Here they are, with the contrast of each. Text needs at least 4.5 to 1.",
    before: "caught",
    after: "fixed",
  },

  grid: {
    title: "Press G",
    text: "Below the first headline, every line of text stands on a grid of 8px, large or small. Switch it on, then point at something to read its measurements.",
    show: "Show the grid",
    hide: "Hide the grid",
  },

  cost: {
    title: "And what it costs",
    text: "Nothing. It is {files} small files, the same ones for everybody, and a few rules that give each build an address of its own. No server is running, and what you typed on the sketch never left your browser.",
  },

  end: {
    text: "If you read this far, I think we would enjoy working together.",
    cta: { label: "Say hello", href: "/contact" },
    name: "Prerita",
  },
};

export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
