import type { StyleId } from "./builtStyles";

/**
 * What the build agent (lib/buildLog.ts) says about each style of the built site: the idea, the choices, what every part of
 * the sketch turns into, and the contrast mistake it catches. All of it describes the CSS in src/styles, and
 * tests/buildLog.test.ts checks the sizes, fonts and colours against it.
 */
export type StyleLog = {
  css: string;
  /** What the agent calls it, when this was the look of the last build: "Last time I made you ...". */
  name: string;
  /** Said after reading the sketch. */
  idea: string;
  /** The choices, in this order. */
  set: { layout: string; typeface: string; labels: string; colours: string; menu: string };
  /** What each part of a page becomes, in the order of the parts in lib/buildLog.ts. */
  home: [name: string, projects: string, posts: string, stories: string, logos: string];
  work: [title: string, projects: string, older: string, drawings: string];
  about: [portrait: string, story: string, lastLine: string, button: string];
  contact: [title: string, email: string, socials: string];
  caseStudy: { header: string; facts: string; screenshots: string; drawing: string; steps: string; titles: string; end: string };
  /** A colour that was too weak against another one, and its fix. `was` is the ratio it had. */
  contrast: { say: string; token: string; from: string; to: string; on: string; was: string };
  /**
   * Another mistake, one that really happened while this style was made. `right` is in the CSS, and `wrong` is what stood
   * there first. */
  slip?: { check: string; found: string; say: string; right: string; wrong: string };
  /** The first choices, put on the plain words before there is a stylesheet: typeface, colours and the width of the page. */
  look: { font: string; weight: number; page: string; ink: string; width: number };
};

export const STYLE_LOGS: Record<StyleId, StyleLog> = {
  quiet: {
    css: "src/styles/rendered.css",
    name: "the quiet one, in a single column",
    idea: "The sketch is loose and playful. The finished site should be calm and quick to read, so I'll take the lines and boxes away and let the words do the work.",
    set: {
      layout: "one column, 540px wide",
      typeface: "Geist, bold for headlines",
      labels: "Geist Mono",
      colours: "black, white and three greys",
      menu: "a small floating bar, no header",
    },
    home: ["one big headline", "rows with a logo, and a preview when you point", "a list of links", "short notes with watercolors", "a quiet 4 by 2 grid"],
    work: ["a headline and one line", "rows with a logo and one line each", "a second list, under Archive", "left on the sketch"],
    about: ["a watercolor portrait", "one column of plain text", "larger, to close the page", "a link to the contact page"],
    contact: ["a headline and one line", "a row with a copy button", "3 rows: LinkedIn, Medium, X"],
    caseStudy: {
      header: "a header with the logo",
      facts: "a few short facts",
      screenshots: "the first one leads, up to 800px wide",
      drawing: "left on the sketch",
      steps: "a numbered list",
      titles: "small grey labels, and an index beside the text",
      end: "links to the next case studies",
    },
    look: { font: "--font-r-sans", weight: 400, page: "#ffffff", ink: "#1a1a1a", width: 540 },
    contrast: { say: "The small grey text is too light to read comfortably", token: "--r-muted", from: "#818181", to: "#737373", on: "#ffffff", was: "3.9" },
  },
  soft: {
    css: "src/styles/built/soft.css",
    name: "the one with the big round cards",
    idea: "The boxes in the sketch are good, they only need softer edges. I'll make everything one stack of big round cards, and give each project the colour of its own screens.",
    set: {
      layout: "one stack of cards, 1160px wide",
      typeface: "Onest, large and tight",
      labels: "Onest, a size smaller",
      colours: "white, butter, and one per project",
      menu: "a round bar that stays at the top",
    },
    home: ["a butter card with a portrait", "big cards, each in its own colour", "one grey card with 5 rows", "outlined cards with watercolors", "8 small tiles"],
    work: ["a very large headline", "big cards, each in its own colour", "one grey card, under Archive", "kept where there are no screens"],
    about: ["a watercolor on a butter card", "one narrow column", "larger, to close the story", "a black card with one button"],
    contact: ["a very large headline", "the biggest card, with a copy button", "3 cards: LinkedIn, Medium, X"],
    caseStudy: {
      header: "a card in the colour of the product",
      facts: "one line along the bottom of that card",
      screenshots: "cards as wide as the page",
      drawing: "part of the first card",
      steps: "a grid of small cards",
      titles: "on the left, with the text beside them",
      end: "cards for the next case studies",
    },
    look: { font: "--font-onest", weight: 400, page: "#ffffff", ink: "#17181a", width: 1160 },
    contrast: { say: "The grey text is too light to read comfortably", token: "--r-muted", from: "#8a8d93", to: "#5f6166", on: "#ffffff", was: "3.3" },
    slip: { check: "check at 390px", found: "the email breaks in two", say: "On a phone the email address does not fit on one line. The envelope beside it can go, that is enough.", right: '.r-email .r-mark { display: none; }', wrong: '.r-email .r-mark { display: grid; }' },
  },
  editorial: {
    css: "src/styles/built/editorial.css",
    name: "the one that looks like a magazine",
    idea: "There is a lot worth reading here, so I'll treat it like a magazine. One serif, thin rules, very large titles, and the name of each section out in the margin.",
    set: {
      layout: "titles in the margin, text beside them",
      typeface: "Newsreader, very light when it is large",
      labels: "Newsreader italic",
      colours: "black, white, and blue for links",
      menu: "one line of text over a rule",
    },
    home: ["a headline up to 204px tall", "large names, with a picture beside each", "a contents page", "short columns with watercolors", "printed in black and grey"],
    work: ["one word, up to 204px tall", "large names, with a picture beside each", "a plain list, under Archive", "kept where there are no screens"],
    about: ["a watercolor that stays while you read", "one column, starting larger", "the largest line on the page", "a link in blue italics"],
    contact: ["a very large headline", "one line across the page, with a copy button", "3 lines: LinkedIn, Medium, X"],
    caseStudy: {
      header: "a cover line in light serif",
      facts: "one row under a rule",
      screenshots: "printed to the edges of the page",
      drawing: "a full page plate in its own colour",
      steps: "three columns of short lines",
      titles: "in the margin, and they stay while you read",
      end: "the next features, side by side",
    },
    look: { font: "--font-newsreader", weight: 400, page: "#ffffff", ink: "#111111", width: 1520 },
    contrast: { say: "The grey captions are too light on white", token: "--r-muted", from: "#8c8c8c", to: "#5b5b5b", on: "#ffffff", was: "3.4" },
    slip: { check: "compare with the plan", found: "1 rule loses", say: "The closing line of a case study should be the largest text on the page, and another rule keeps it small. Making mine win.", right: 'font-size: clamp(32px, 4.4vw, 68px);', wrong: 'font-size: 24px;' },
  },
  blocks: {
    css: "src/styles/built/blocks.css",
    name: "the loud one, with the bands of colour",
    idea: "The sketch is drawn in black pen, so the finished site can be loud. Flat colour from edge to edge, huge black type, square corners, and no shadows at all.",
    set: {
      layout: "bands as wide as the window",
      typeface: "Archivo, at its widest and heaviest",
      labels: "Archivo, bold",
      colours: "red, pink, sky, green and yellow",
      menu: "on top of the first band",
    },
    home: ["the drawing, sitting on her name", "a band of colour each", "rows between thick lines", "short notes with watercolors", "a grid with black lines"],
    work: ["one word across a yellow band", "a band of colour each", "rows between thick lines, under Archive", "kept where there are no screens"],
    about: ["a watercolor beside the story", "one column, starting in bold", "a pink band of its own", "a red band with one button"],
    contact: ["black on a green band", "a pink band with a copy button", "3 rows: LinkedIn, Medium, X"],
    caseStudy: {
      header: "the name, as large as it fits",
      facts: "a black strip across the page",
      screenshots: "edge to edge, one under the other",
      drawing: "large, on a white band",
      steps: "big bold rows",
      titles: "huge, with the text beside them",
      end: "a band for each of the next ones",
    },
    look: { font: "--font-archivo", weight: 500, page: "#ffffff", ink: "#0b0b0b", width: 1280 },
    contrast: { say: "White words on the red band are hard to read", token: "--on-red", from: "#ffffff", to: "#0b0b0b", on: "#ff5b3a", was: "3.1" },
    slip: { check: "check at 390px", found: "a word breaks in two", say: "The headline of the about page is too wide for a phone, it splits a word at the edge. Sizing it by its longest word instead.", right: 'font-size: min(clamp(52px, 16.4vw, 120px), var(--fit));', wrong: 'font-size: 72px;' },
  },
  night: {
    css: "src/styles/built/night.css",
    name: "the dark one",
    idea: "The screens are the brightest thing in the sketch, so I'll turn the lights off around them. Dark plum, large light type, and one warm colour for links.",
    set: {
      layout: "wide and dark, 1440px at most",
      typeface: "Instrument Sans, large and light",
      labels: "Instrument Sans, in peach",
      colours: "plum, peach and warm white",
      menu: "one quiet line at the top",
    },
    home: ["large type beside a lit portrait", "panels, and the others dim when you point", "a list between thin lines", "watercolors on white paper", "8 lit tiles"],
    work: ["one word, very large", "panels, and the others dim when you point", "a list between thin lines, under Archive", "kept where there are no screens"],
    about: ["a watercolor that glows a little", "one column, starting larger", "large, in peach", "a peach button"],
    contact: ["a very large headline", "one large line with a copy button", "3 rows: LinkedIn, Medium, X"],
    caseStudy: {
      header: "large type, straight on the dark",
      facts: "a few short facts",
      screenshots: "each one lights up as you reach it",
      drawing: "on lit paper",
      steps: "two columns between thin lines",
      titles: "large, with a list of them on the left",
      end: "panels for the next case studies",
    },
    look: { font: "--font-instrument", weight: 400, page: "#170f1c", ink: "#f4e9f1", width: 1440 },
    contrast: { say: "The quiet text is too dark on plum", token: "--r-muted", from: "#7d6a7d", to: "#b7a3b6", on: "#170f1c", was: "3.8" },
    slip: { check: "click every link", found: "7 do not respond", say: "An empty part of the text lies over the list of sections, so it takes the clicks. A margin does the same job without covering anything.", right: '.r-block { margin: 104px 0 0 calc(33.333% + 16px);', wrong: '.r-block { margin: 104px 0 0; padding-left: calc(33.333% + 16px);' },
  },
  blush: {
    css: "src/styles/built/blush.css",
    name: "the pink one",
    idea: "This sketch would make a lovely small book, so I'll print it in two inks. Pink paper, dark red for everything else, and the real colours only where the work is.",
    set: {
      layout: "boxes with a 2px line, 1080px wide",
      typeface: "Young Serif for titles, Figtree for text",
      labels: "Figtree, a little bolder",
      colours: "two inks: pink and oxblood",
      menu: "one line, with a round button",
    },
    home: ["a serif headline and a pink portrait", "boxes, in full colour when you point", "a list between dark lines", "watercolors in two inks", "one box with 8 logos"],
    work: ["one word in serif", "boxes, in full colour when you point", "a list between dark lines, under Archive", "kept where there are no screens"],
    about: ["a watercolor in two inks", "one column, starting in serif", "large, to close the story", "a dark box with one button"],
    contact: ["a serif headline and one line", "a dark row with a copy button", "3 rows: LinkedIn, Medium, X"],
    caseStudy: {
      header: "a dark cover with pink type",
      facts: "a small table under the title",
      screenshots: "framed, and always in full colour",
      drawing: "printed on the cover",
      steps: "a table with two columns",
      titles: "serif, with the text beside them",
      end: "boxes for the next case studies",
    },
    look: { font: "--font-figtree", weight: 500, page: "#ffd3dc", ink: "#5c0a24", width: 1080 },
    contrast: { say: "The red ink is too light on the pink paper", token: "--ox", from: "#c0395c", to: "#5c0a24", on: "#ffd3dc", was: "3.9" },
    slip: { check: "check at 360px", found: "the email breaks in two", say: "The email address is a little too wide for a small phone. Letting it shrink further.", right: 'font-size: clamp(19px, 5vw, 58px);', wrong: 'font-size: 22px;' },
  },
};
