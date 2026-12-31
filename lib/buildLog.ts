import { STYLE_LOGS } from "./buildLogStyles";
import type { BuildLine } from "./buildSession";
import type { StyleId } from "./builtStyles";
import type { Visitor } from "./buildVisitor";

/**
 * The fake build: an AI agent that turns the sketch into the rendered site. It says what it is about to do, then reads,
 * decides, writes and checks, and it catches a mistake of its own. It always runs in full, and it explains the page the
 * visitor is on: what each part of the sketch becomes. The look it settles on is new every time (lib/builtStyles.ts), and
 * lib/buildLogStyles.ts holds what it says about each. No two builds are quite the same: the wording, the pace and the
 * mistake it makes vary, and it reacts to what the visitor changed on the sketch (lib/buildVisitor.ts). While it works, the
 * page comes together in the preview beside the log (lib/buildPreview.ts): `step` and `shows` say what a line changes there.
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

/** A part of the sketch, what it becomes, and where that is on the finished page. */
type Step = [sketch: string, finished: string, shows?: string];

/** The parts of a sketch page, and where they end up. What each becomes is in STYLE_LOGS, in the same order. */
const PAGES: Record<Exclude<Page, "caseStudy">, { name: string; parts: [sketch: string, shows?: string][] }> = {
  home: {
    name: "the home page",
    parts: [["name and greeting", ".r-hero"], ["3 project cards", ".r-work"], ["5 posts", ".r-writing"], ["3 stories outside work", ".r-outside"], ["8 team logos", ".r-teams"]],
  },
  work: {
    name: "the work page",
    parts: [["title and intro", ".r-page-head"], ["5 project cards", ".r-section-first"], ["4 older projects", ".r-archive"], ["drawings on the cards"]],
  },
  about: {
    name: "the about page",
    parts: [["pencil drawings", ".r-portrait"], ["your story", ".r-about-text"], ["last line of it", ".r-about-outro"], ["button at the end", ".r-end"]],
  },
  contact: {
    name: "the contact page",
    parts: [["title and intro", ".r-page-head"], ["handwritten email", ".r-email"], ["social icons", ".r-contacts .r-row-wrap:not(.r-email)"]],
  },
};

function caseStudySteps({ screenshots, processSteps }: CaseStudy, style: StyleId): Step[] {
  const to = STYLE_LOGS[style].caseStudy;
  return [
    ["company and title", to.header, ".r-case-head, .r-case-lede"],
    ["role, duration, tools", to.facts, ".r-meta"],
    screenshots > 0
      ? [screenshots === 1 ? "1 screenshot" : `${screenshots} screenshots`, to.screenshots, ".r-figure"]
      : ["pencil drawing", to.drawing, ".r-case-top .r-shot"],
    ...(processSteps > 0 ? [[`${processSteps} process steps`, to.steps, ".r-steps"] as Step] : []),
    ["section titles", to.titles, ".r-block"],
    ["end of the page", to.end, ".r-rows-pair, .r-end"],
  ];
}

function pageSteps(page: Exclude<Page, "caseStudy">, style: StyleId): Step[] {
  const finished: string[] = STYLE_LOGS[style][page];
  const steps = PAGES[page].parts.map(([part, shows], i): Step => [part, finished[i], shows]);
  return page === "contact" ? [...steps, ["preview box", "left out, this page replaces it"]] : steps;
}

/** What makes one build different from the next. Without it (in the tests) a build is always the same. */
export type Run = {
  random?: () => number;
  visitor?: Visitor;
  /** The stylesheet this build ends in, to show some of it while it is written. */
  css?: string;
};

/** How long a build takes, in milliseconds: long enough to watch the page come together, short enough to wait for. */
const LENGTH = [19_000, 23_000];

/** What the agent says about what the visitor did, if there is something to say. */
function aboutVisitor({ words, removed, drawings }: Visitor, pick: (options: string[]) => string): string | undefined {
  const said: string[] = [];
  if (words.length > 0) {
    const more = words.length > 2 ? ` and ${words.length - 1} more` : words.length === 2 ? ` and "${words[1]}"` : "";
    said.push(pick([`You wrote "${words[0]}"${more}. I'll keep your words as they are.`, `I see you changed the text: "${words[0]}"${more}. That goes in the way you wrote it.`]));
  }
  if (removed > 0) said.push(removed === 1 ? "You took one thing out, so I'll leave it out too." : `You took ${removed} things out, so I'll leave them out too.`);
  if (drawings > 0) said.push(`Your ${drawings === 1 ? "drawing stays" : `${drawings} pencil lines stay`} on the sketch, the finished page is type and pictures.`);
  return said.length > 0 ? said.slice(0, 2).join(" ") : undefined;
}

/** The most telling lines of a stylesheet: the choices at its top, without the comments. `mistake` is still in them. */
export function excerpt(css: string, mistake?: { token: string; from: string; to: string }) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((line) => line.trim());
  const from = Math.max(0, plain.findIndex((line) => line.includes("--r-page") || line.includes("--r-text")));
  return plain.slice(from, from + 9).map((line) => {
    const text = line.trim();
    return mistake && text.startsWith(`${mistake.token}:`) ? text.replace(mistake.to, mistake.from) : text;
  });
}

/**
 * `path` is the sketch page the build was started from. Pages without a finished version get the home page.
 * `style` is the look the build ends in (lib/builtStyles.ts). `run` makes it a build of its own.
 */
export function buildLines(path: string, edits: number, caseStudy?: CaseStudy, style: StyleId = "quiet", run: Run = {}): BuildLine[] {
  const page: Page = caseStudy ? "caseStudy" : path === "/work" ? "work" : path === "/about" ? "about" : path === "/contact" ? "contact" : "home";
  const name = page === "caseStudy" ? `the ${caseStudy!.company} case study` : PAGES[page].name;
  const steps = page === "caseStudy" ? caseStudySteps(caseStudy!, style) : pageSteps(page, style);
  const yours = edits === 1 ? "1 edit" : `${edits} edits`;
  const { css, idea, set, contrast, slip } = STYLE_LOGS[style];
  const { visitor } = run;
  const random = run.random ?? (() => 0);
  const pick = <T,>(options: T[]) => options[Math.floor(random() * options.length)];
  const noticed = visitor && aboutVisitor(visitor, pick);
  const last = visitor?.last && visitor.last !== style ? STYLE_LOGS[visitor.last].name : undefined;
  // One mistake a build, or it looks careless. The contrast one is in the code it writes and can be seen in the preview.
  const visible = !contrast.pages || contrast.pages.includes(page);
  const slips = slip && (!visible || random() > 0.6) ? slip : undefined;
  const phone = !!visitor && visitor.width < 720;

  const lines: BuildLine[] = [
    { kind: "prompt", text: "Build the finished site from this sketch", takes: 650 },

    { kind: "say", text: pick(["I'll look at the sketch first, then the words on it.", "Let me see what is on the sketch before I decide anything.", "Starting with the sketch, and what it says."]), takes: 700 },
    { kind: "read", text: "your canvas", note: edits === 0 ? "no edits yet" : `${yours} of yours`, takes: 620 },
    { kind: "read", text: "lib/landingContent.ts", note: "3 projects, 5 posts, 8 teams", takes: 240 },
    { kind: "read", text: "lib/workData.ts", note: "9 case studies", takes: 380 },
    { kind: "read", text: "lib/aboutContent.ts", takes: 120 },
    { kind: "read", text: "lib/contactContent.ts", takes: 110, step: "words" },
    ...(noticed ? [{ kind: "say", text: noticed, takes: 1500 } as BuildLine] : []),

    ...(last ? [{ kind: "say", text: pick([`Last time I made you ${last}. I'll go somewhere else with it now.`, `You already have ${last}, so this one should look nothing like it.`]), takes: 1000 } as BuildLine] : []),
    { kind: "say", text: idea, takes: 1700 },
    { kind: "set", text: "layout", note: set.layout, takes: 420, step: "layout" },
    { kind: "set", text: "typeface", note: set.typeface, takes: 420, step: "typeface" },
    { kind: "set", text: "small labels", note: set.labels, takes: 200 },
    { kind: "set", text: "colours", note: set.colours, takes: 420, step: "colours" },
    { kind: "set", text: "menu", note: set.menu, takes: 300, step: "menu" },
    { kind: "write", text: css, ...(run.css ? { code: excerpt(run.css, slips ? undefined : contrast), length: run.css.trimEnd().split("\n").length } : {}), takes: 3000 },

    { kind: "say", text: pick(["Now the parts every page shares.", "Next, what all the pages have in common.", "Now the pieces I'll use on every page."]), takes: 450 },
    { kind: "write", text: "components/rendered/FloatingBar.tsx", note: "the menu", takes: 420 },
    { kind: "write", text: "components/rendered/Mark.tsx", note: "logo tiles", takes: 220 },
    { kind: "write", text: "components/rendered/Content.tsx", note: edits === 0 ? "all the text" : `with your ${yours}`, takes: 340 },
    { kind: "write", text: "src/layouts/Rendered.astro", takes: 220 },

    { kind: "say", text: `You started this from ${name}, so I'll do that one first.${phone ? " You're on a phone, so I'll look at it in that size." : ""} This is what the sketch turns into:`, takes: 1100 },
    ...steps.map(([sketch, finished, shows], i): BuildLine => ({ kind: "turn", text: sketch, note: finished, shows, takes: [820, 700, 860, 640, 740, 700][i] })),
    { kind: "write", text: PAGE_FILES[page], takes: 560, step: "rest" },

    { kind: "say", text: pick(["The other pages follow the same rules.", "That works. The other pages get the same treatment.", "Good. Now the rest of the pages, in the same way."]), takes: 450 },
    ...(Object.keys(PAGE_FILES) as Page[])
      .filter((p) => p !== page)
      .map((p, i): BuildLine => ({ kind: "write", text: PAGE_FILES[p], takes: [280, 200, 320, 180][i] })),

    { kind: "say", text: pick(["Checking my work before I build it.", "Before I build it, let me check what I made.", "Let me look for mistakes first."]), takes: 500 },
    { kind: "run", text: "astro check", note: "0 errors", takes: 1100 },
    ...(slips
      ? ([
          { kind: "run", text: slips.check, note: slips.found, failed: true, takes: 700 },
          { kind: "say", text: slips.say, takes: 1400 },
          { kind: "edit", text: css, note: `${slips.what}: ${slips.from} → ${slips.to}`, takes: 420 },
          { kind: "run", text: slips.check, note: "all good", takes: 480 },
        ] as BuildLine[])
      : ([
          { kind: "run", text: "contrast check", note: "1 problem", failed: true, takes: 600, step: "mistake" },
          { kind: "say", text: `${contrast.say}: ${contrast.was} to 1, and it needs 4.5. Fixing it.`, takes: 1200 },
          { kind: "edit", text: css, note: `${contrast.token}: ${contrast.from} → ${contrast.to}`, takes: 420, step: "fixed" },
          { kind: "run", text: "contrast check", note: "all good", takes: 480 },
        ] as BuildLine[])),
    { kind: "run", text: "astro build", note: "13 pages", takes: 1500 },

    { kind: "done", text: "Your site is ready.", takes: 0 },
  ];
  return pace(lines, random, !!run.random, run.css);
}

/**
 * Tokens in the files it reads and writes, four characters to one. A page counts with its component. `bun test` checks them
 * against the files, someone who works with agents knows what a file costs.
 */
export const FILE_TOKENS: Record<string, number> = {
  "lib/landingContent.ts": 1400,
  "lib/workData.ts": 8900,
  "lib/aboutContent.ts": 600,
  "lib/contactContent.ts": 160,
  "components/rendered/FloatingBar.tsx": 940,
  "components/rendered/Mark.tsx": 200,
  "components/rendered/Content.tsx": 1400,
  "src/layouts/Rendered.astro": 850,
  [PAGE_FILES.home]: 1540,
  [PAGE_FILES.work]: 790,
  [PAGE_FILES.caseStudy]: 1870,
  [PAGE_FILES.about]: 480,
  [PAGE_FILES.contact]: 690,
};

function tokensOf(line: BuildLine, css: string) {
  // It thinks before it speaks.
  if (line.kind === "say") return line.text.length;
  if (line.kind === "read") return FILE_TOKENS[line.text] ?? 2400;
  if (line.kind === "write") return FILE_TOKENS[line.text] ?? (css.length || 16_000) / 4;
  return line.kind === "prompt" ? 1200 : line.kind === "done" ? 0 : 90;
}

/** Uneven timing, as work is, that still adds up to a length worth waiting for. */
function pace(lines: BuildLine[], random: () => number, uneven: boolean, css = ""): BuildLine[] {
  const raw = lines.map((line) => line.takes * (uneven ? 0.65 + random() * 0.7 + (random() > 0.93 ? 0.8 : 0) : 1));
  const sum = raw.reduce((total, t) => total + t, 0);
  const scale = Math.min(LENGTH[1], Math.max(LENGTH[0], sum)) / sum;
  return lines.map((line, i) => ({
    ...line,
    takes: line.takes === 0 ? 0 : Math.max(60, Math.round(raw[i] * scale)),
    tokens: Math.round(tokensOf(line, css) * (uneven ? 0.95 + random() * 0.1 : 1)),
  }));
}

/** Lines that appear when the visitor stops a build. */
export const STOP_LINES: BuildLine[] = [
  { kind: "prompt", text: "Stop", takes: 450 },
  { kind: "say", text: "Stopping. I'll clear away the unfinished files.", takes: 700 },
  { kind: "run", text: "git restore .", note: "clean", takes: 550 },
  { kind: "stopped", text: "Stopped. Your sketch and your edits are untouched.", takes: 0 },
];
