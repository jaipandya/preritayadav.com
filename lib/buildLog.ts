import type { BuildLine } from "./buildSession";

/**
 * The fake build: an AI agent that turns the sketch into the rendered site. It says what it is about to do, then reads,
 * decides, writes and checks, and it catches a mistake of its own. It always runs in full, and it explains the page the
 * visitor is on: what each part of the sketch becomes.
 *
 * The story is invented, the facts are not. tests/buildLog.test.ts checks the files, counts, sizes and colours it names,
 * and the edits it reports are the visitor's own.
 *
 * `takes` is how long a line lasts, in milliseconds. The note after a file or command appears when it is finished.
 * Reading is quick, writing slower, and checking and building take the longest.
 */

/** What the finished page of a case study shows. Not every one has screenshots or process steps. */
export type CaseStudy = { company: string; screenshots: number; processSteps: number };

const PAGE_FILES = {
  home: "src/pages/rendered.astro",
  work: "src/pages/rendered/work.astro",
  caseStudy: "src/pages/rendered/work/[slug].astro",
  about: "src/pages/rendered/about.astro",
  contact: "src/pages/rendered/contact.astro",
};

type Page = keyof typeof PAGE_FILES;

/** A part of the sketch, and what it becomes. */
type Step = [sketch: string, finished: string];

const PAGES: Record<Exclude<Page, "caseStudy">, { name: string; steps: Step[] }> = {
  home: {
    name: "the home page",
    steps: [
      ["name and greeting", "one big headline"],
      ["3 project cards", "rows with a logo, and a preview when you point"],
      ["5 posts", "a list of links"],
      ["3 stories outside work", "short notes with watercolors"],
      ["8 team logos", "a quiet 4 by 2 grid"],
    ],
  },
  work: {
    name: "the work page",
    steps: [
      ["title and intro", "a headline and one line"],
      ["5 project cards", "rows with a logo and one line each"],
      ["4 older projects", "a second list, under Archive"],
      ["drawings on the cards", "left on the sketch"],
    ],
  },
  about: {
    name: "the about page",
    steps: [
      ["pencil drawings", "a watercolor portrait"],
      ["your story", "one column of plain text"],
      ["last line of it", "larger, to close the page"],
      ["button at the end", "a link to the contact page"],
    ],
  },
  contact: {
    name: "the contact page",
    steps: [
      ["title and intro", "a headline and one line"],
      ["handwritten email", "a row with a copy button"],
      ["social icons", "3 rows: LinkedIn, Medium, X"],
      ["preview box", "left out, this page replaces it"],
    ],
  },
};

function caseStudySteps({ screenshots, processSteps }: CaseStudy): Step[] {
  return [
    ["company and title", "a header with the logo"],
    ["role, duration, tools", "a few short facts"],
    ...(screenshots > 0 ? [[screenshots === 1 ? "1 screenshot" : `${screenshots} screenshots`, "the first one leads, up to 800px wide"] as Step] : []),
    ...(processSteps > 0 ? [[`${processSteps} process steps`, "a numbered list"] as Step] : []),
    ["section titles", "small grey labels, and an index beside the text"],
    ["end of the page", "links to the next case studies"],
  ];
}

/** `path` is the sketch page the build was started from. Pages without a finished version get the home page. */
export function buildLines(path: string, edits: number, caseStudy?: CaseStudy): BuildLine[] {
  const page: Page = caseStudy ? "caseStudy" : path === "/work" ? "work" : path === "/about" ? "about" : path === "/contact" ? "contact" : "home";
  const { name, steps } = page === "caseStudy" ? { name: `the ${caseStudy!.company} case study`, steps: caseStudySteps(caseStudy!) } : PAGES[page];
  const yours = edits === 1 ? "1 edit" : `${edits} edits`;

  return [
    { kind: "prompt", text: "Build the finished site from this sketch", takes: 650 },

    { kind: "say", text: "I'll look at the sketch first, then the words on it.", takes: 400 },
    { kind: "read", text: "your canvas", note: edits === 0 ? "no edits yet" : `${yours} of yours`, takes: 520 },
    { kind: "read", text: "lib/landingContent.ts", note: "3 projects, 5 posts, 8 teams", takes: 200 },
    { kind: "read", text: "lib/workData.ts", note: "9 case studies", takes: 300 },
    { kind: "read", text: "lib/aboutContent.ts", takes: 100 },
    { kind: "read", text: "lib/contactContent.ts", takes: 90 },

    { kind: "say", text: "The sketch is loose and playful. The finished site should be calm and quick to read, so I'll take the lines and boxes away and let the words do the work.", takes: 1300 },
    { kind: "set", text: "layout", note: "one column, 540px wide", takes: 260 },
    { kind: "set", text: "typeface", note: "Geist, bold for headlines", takes: 240 },
    { kind: "set", text: "small labels", note: "Geist Mono", takes: 180 },
    { kind: "set", text: "colours", note: "black, white and three greys", takes: 220 },
    { kind: "set", text: "menu", note: "a small floating bar, no header", takes: 260 },
    { kind: "write", text: "src/styles/rendered.css", takes: 560 },

    { kind: "say", text: "Now the parts every page shares.", takes: 300 },
    { kind: "write", text: "components/rendered/FloatingBar.tsx", note: "the menu", takes: 380 },
    { kind: "write", text: "components/rendered/Mark.tsx", note: "logo tiles", takes: 200 },
    { kind: "write", text: "components/rendered/Content.tsx", note: edits === 0 ? "all the text" : `all the text, with your ${yours}`, takes: 320 },
    { kind: "write", text: "src/layouts/Rendered.astro", takes: 200 },

    { kind: "say", text: `You started this from ${name}, so I'll do that one first. This is what the sketch turns into:`, takes: 900 },
    ...steps.map(([sketch, finished], i): BuildLine => ({ kind: "turn", text: sketch, note: finished, takes: [520, 430, 560, 390, 470, 420][i] })),
    { kind: "write", text: PAGE_FILES[page], takes: 520 },

    { kind: "say", text: "The other pages follow the same rules.", takes: 300 },
    ...(Object.keys(PAGE_FILES) as Page[])
      .filter((p) => p !== page)
      .map((p, i): BuildLine => ({ kind: "write", text: PAGE_FILES[p], takes: [260, 190, 310, 170][i] })),

    { kind: "say", text: "Checking my work before I build it.", takes: 350 },
    { kind: "run", text: "astro check", note: "0 errors", takes: 1200 },
    { kind: "run", text: "contrast check", note: "1 problem", failed: true, takes: 480 },
    { kind: "say", text: "The small grey text is too light to read comfortably: 3.9 to 1, and it needs 4.5. Making it darker.", takes: 1000 },
    { kind: "edit", text: "src/styles/rendered.css", note: "--r-muted: #808080 → #737373", takes: 320 },
    { kind: "run", text: "contrast check", note: "all good", takes: 420 },
    { kind: "run", text: "astro build", note: "13 pages", takes: 1400 },

    { kind: "done", text: "Your site is ready.", takes: 0 },
  ];
}

/** Lines that appear when the visitor stops a build. */
export const STOP_LINES: BuildLine[] = [
  { kind: "prompt", text: "Stop", takes: 450 },
  { kind: "say", text: "Stopping. I'll clear away the unfinished files.", takes: 700 },
  { kind: "run", text: "git restore .", note: "clean", takes: 550 },
  { kind: "stopped", text: "Stopped. Your sketch and your edits are untouched.", takes: 0 },
];
