import type { ContextResponse, PlanResponse } from "./builtSite/api";
import type { Run as ApiRun } from "./builtSite/run";
import type { BuildLine } from "./buildSession";
import type { Visitor } from "./buildVisitor";

/**
 * The fake build: an AI agent that turns the sketch into the rendered site. It says what it is about to do, then reads,
 * decides, writes and checks, and it catches a mistake of its own. It always runs in full, and it explains the page the
 * visitor is on: what each part of the sketch becomes. The look it settles on is new every time (lib/builtStyles.ts). No two
 * builds are quite the same: the wording, the pace and the mistake it makes vary, and it reacts to what the visitor changed on
 * the sketch (lib/buildVisitor.ts).
 *
 * `gets` is what a line asks the API for (lib/builtSite). It is not over before the answer is there, and the preview beside
 * the log is put together from the answers. What the agent says about a style comes from there too: the opening lines need
 * nothing, and the rest is written once the plan has arrived.
 *
 * The story is invented, the facts are not. tests/buildLog.test.ts checks the files, counts, sizes and colours it names,
 * and the edits it reports are the visitor's own.
 *
 * `takes` is how long a line lasts at least, in milliseconds. The note after a file or command appears when it is finished.
 * Reading is quick, writing slower, and checking and building take the longest.
 */

/** What the finished page of a case study shows. Not every one has screenshots or process steps. */
export type CaseStudy = { company: string; screenshots: number; processSteps: number };

export const PAGE_FILES = {
  home: "src/pages/rendered.astro",
  work: "src/pages/rendered/work.astro",
  caseStudy: "src/pages/rendered/work/[slug].astro",
  about: "src/pages/rendered/about.astro",
  contact: "src/pages/rendered/contact.astro",
};
export type PageKind = keyof typeof PAGE_FILES;

/** Where the words of a page are. */
export const SOURCES: Record<PageKind, string> = {
  home: "lib/landingContent.ts",
  work: "lib/workData.ts",
  caseStudy: "lib/workData.ts",
  about: "lib/aboutContent.ts",
  contact: "lib/contactContent.ts",
};

/** `page` is the name in the API: "home", "about", "work/ema-persona-chatbot". */
export const pageKind = (page: string): PageKind =>
  page.startsWith("work/") ? "caseStudy" : page === "work" || page === "about" || page === "contact" ? page : "home";

/**
 * A part of the sketch, what it becomes, the sections of the finished page it asks for (`figure-*` is every one that starts
 * like that), and what the preview draws a line around.
 */
type Step = [sketch: string, finished: string, sections: string[], shows?: string];

/** The parts of a sketch page, and where they end up. What each becomes is in the plan, in the same order. */
const PAGES: Record<Exclude<PageKind, "caseStudy">, { name: string; parts: [sketch: string, sections: string[], shows?: string][] }> = {
  home: {
    name: "the home page",
    parts: [
      ["name and greeting", ["hero"], ".r-hero"],
      ["3 project cards", ["work"], ".r-work"],
      ["5 posts", ["writing"], ".r-writing"],
      ["3 stories outside work", ["outside"], ".r-outside"],
      ["8 team logos", ["teams"], ".r-teams"],
    ],
  },
  work: {
    name: "the work page",
    parts: [
      ["title and intro", ["back", "page-head"], ".r-page-head"],
      ["5 project cards", ["work"], ".r-section-first"],
      ["4 older projects", ["archive"], ".r-archive"],
      ["drawings on the cards", []],
    ],
  },
  about: {
    name: "the about page",
    parts: [
      ["pencil drawings", ["page-head", "portrait"], ".r-portrait"],
      ["your story", ["about-text"], ".r-about-text"],
      ["last line of it", ["about-outro"], ".r-about-outro"],
      ["button at the end", ["end"], ".r-end"],
    ],
  },
  contact: {
    name: "the contact page",
    parts: [
      ["title and intro", ["back", "page-head"], ".r-page-head"],
      ["handwritten email", ["contacts"], ".r-email"],
      ["social icons", [], ".r-contacts .r-row-wrap:not(.r-email)"],
    ],
  },
};

function caseStudySteps({ screenshots, processSteps }: CaseStudy, plan: PlanResponse): Step[] {
  const to = plan.caseStudy;
  return [
    ["company and title", to.header, ["float-back", "case-top"], ".r-case-head, .r-case-lede"],
    ["role, duration, tools", to.facts, [], ".r-meta"],
    screenshots > 0
      ? [screenshots === 1 ? "1 screenshot" : `${screenshots} screenshots`, to.screenshots, ["figure-*", "glance"], ".r-figure"]
      : ["pencil drawing", to.drawing, [], ".r-case-top .r-shot"],
    ...(processSteps > 0 ? [[`${processSteps} process steps`, to.steps, ["process"], ".r-steps"] as Step] : []),
    ["section titles", to.titles, ["index", "overview", "approach", "contributions", "extra-*", "outcome", "learned"], ".r-block"],
    ["end of the page", to.end, ["rows-pair", "end"], ".r-rows-pair, .r-end"],
  ];
}

function pageSteps(page: Exclude<PageKind, "caseStudy">, plan: PlanResponse): Step[] {
  const finished: string[] = plan[page];
  const steps = PAGES[page].parts.map(([part, sections, shows], i): Step => [part, finished[i], sections, shows]);
  return page === "contact" ? [...steps, ["preview box", "left out, this page replaces it", []]] : steps;
}

/** What makes one build different from the next. Without it (in the tests) a build is always the same. */
export type Run = { random?: () => number; visitor?: Visitor };

/** What the opening takes, and what the rest does: long enough to watch the page come together, short enough to wait for. */
const OPENING = [2_300, 3_200];
const REST = [17_000, 20_500];
/** Both together, before the rest is known. */
export const ABOUT = 21_500;

type Choose = (options: string[]) => string;
const picker = (random: () => number): Choose => (options) => options[Math.floor(random() * options.length)];

/** What the agent says about what the visitor did, if there is something to say. */
function aboutVisitor({ words, removed, drawings }: Visitor, pick: Choose): string | undefined {
  const said: string[] = [];
  if (words.length > 0) {
    const more = words.length > 2 ? ` and ${words.length - 1} more` : words.length === 2 ? ` and "${words[1]}"` : "";
    said.push(pick([`You wrote "${words[0]}"${more}. I'll keep your words as they are.`, `I see you changed the text: "${words[0]}"${more}. That goes in the way you wrote it.`]));
  }
  if (removed > 0) said.push(removed === 1 ? "You took one thing out, so I'll leave it out too." : `You took ${removed} things out, so I'll leave them out too.`);
  if (drawings > 0) said.push(`Your ${drawings === 1 ? "drawing stays" : `${drawings} pencil lines stay`} on the sketch, the finished page is type and pictures.`);
  return said.length > 0 ? said.slice(0, 2).join(" ") : undefined;
}

/** The most telling lines of a stylesheet: the choices at its top. */
export function excerpt(css: string) {
  const lines = css.split("\n");
  const from = Math.max(0, lines.findIndex((line) => line.includes("--r-page") || line.includes("--r-text")));
  const end = lines.indexOf("}", from);
  return lines.slice(from, Math.min(from + 9, end)).map((line) => line.trim());
}

/** "--r-muted: #8a8d93 → #5f6166", or both sides in full when more than one value changed. */
export function changeNote({ old, new: now }: { old: string; new: string }) {
  const [before, after] = [old, now].map((text) => text.trim().replace(/\s*\n\s*/g, " "));
  const property = before.match(/^([\w-]+: )[^;]+;$/)?.[1];
  const short = property && after.startsWith(property) && after.indexOf(";") === after.length - 1;
  return short ? `${before.slice(0, -1)} → ${after.slice(property.length, -1)}` : `${before} → ${after}`;
}

const yoursOf = (edits: number) => (edits === 1 ? "1 edit" : `${edits} edits`);

/** Until the agent has seen everything. `edits` is how many fields the visitor changed. */
export function openingLines(page: string, edits: number, run: Run = {}): BuildLine[] {
  const pick = picker(run.random ?? (() => 0));
  const kind = pageKind(page);
  return pace(
    [
      { kind: "prompt", text: "Build the finished site from this sketch", takes: 650 },
      { kind: "say", text: pick(["I'll look at the sketch first, then the words on it.", "Let me see what is on the sketch before I decide anything.", "Starting with the sketch, and what it says."]), takes: 700 },
      { kind: "read", text: "your canvas", note: edits === 0 ? "no edits yet" : `${yoursOf(edits)} of yours`, takes: 560 },
      { kind: "read", text: SOURCES.home, note: "3 projects, 5 posts, 8 teams", gets: ["context/home"], takes: 230 },
      { kind: "read", text: SOURCES.work, note: "9 case studies", gets: [kind === "caseStudy" ? `context/${page}` : "context/work"], takes: 340 },
      { kind: "read", text: SOURCES.about, gets: ["context/about"], takes: 130 },
      { kind: "read", text: SOURCES.contact, gets: ["context/contact", "plan"], takes: 130, step: "words" },
    ],
    run.random,
    OPENING
  );
}

/** Stands for what a check found, which is not known before it has run. */
const FINDING = "{finding}";

/** A line as it starts: with what is known by then. */
export const starting = (line: BuildLine, { check }: Pick<ApiRun, "check">): BuildLine => (line.text === FINDING ? { ...line, text: check!.findings[0].message, tokens: check!.findings[0].message.length } : line);

/** What an answer adds to the line that asked for it. */
export function answered(line: BuildLine, { css, patch, check }: Pick<ApiRun, "css" | "patch" | "check">): Partial<BuildLine> {
  if (line.kind === "write" && line.step === "theme" && css) return { code: excerpt(css), length: css.trimEnd().split("\n").length, tokens: Math.round(css.length / 4) };
  if (line.kind === "edit" && patch) return { note: changeNote(patch) };
  if (line.kind === "run" && check) return { note: check.summary };
  return {};
}

/** The rest of the build, once the plan is there. `context` is the page it was started from. */
export function buildLines(plan: PlanResponse, context: ContextResponse, edits: number, run: Run = {}): BuildLine[] {
  const { page, sections } = context;
  const kind = pageKind(page);
  const name = kind === "caseStudy" ? `the ${context.facts!.company} case study` : PAGES[kind].name;
  const steps = kind === "caseStudy" ? caseStudySteps(context.facts!, plan) : pageSteps(kind, plan);
  const { css, idea, set, checks, style } = plan;
  const { visitor } = run;
  const pick = picker(run.random ?? (() => 0));
  const noticed = visitor && aboutVisitor(visitor, pick);
  const last = visitor?.last && visitor.last.style !== style ? visitor.last.name : undefined;
  const phone = !!visitor && visitor.width < 720;

  const artifact = `artifacts/pages/${page}`;
  // Every section once: the ones a step asks for, and what is left with the file itself.
  const left = new Set(sections);
  const ask = (patterns: string[]) => {
    const found = [...left].filter((section) => patterns.some((p) => (p.endsWith("*") ? section.startsWith(p.slice(0, -1)) : section === p)));
    for (const section of found) left.delete(section);
    return found.map((section) => `${artifact}/sections/${section}`);
  };
  const turns = steps.map(([sketch, finished, wanted, shows], i): BuildLine => ({ kind: "turn", text: sketch, note: finished, shows, gets: ask(wanted), takes: [820, 700, 860, 640, 740, 700][i] }));
  const others = (of: PageKind) => plan.pages.filter((id) => id !== page && pageKind(id) === of).map((id) => `artifacts/pages/${id}`);

  return pace(
    [
      ...(noticed ? [{ kind: "say", text: noticed, takes: 1500 } as BuildLine] : []),
      ...(last ? [{ kind: "say", text: pick([`Last time I made you ${last}. I'll go somewhere else with it now.`, `You already have ${last}, so this one should look nothing like it.`]), takes: 1000 } as BuildLine] : []),
      { kind: "say", text: idea, takes: 1700 },
      { kind: "set", text: "layout", note: set.layout, takes: 480, step: "layout" },
      { kind: "set", text: "typeface", note: set.typeface, takes: 480, step: "typeface" },
      { kind: "set", text: "small labels", note: set.labels, takes: 200 },
      { kind: "set", text: "colours", note: set.colours, takes: 480, step: "colours" },
      { kind: "set", text: "menu", note: set.menu, takes: 300 },
      { kind: "write", text: css, gets: ["artifacts/theme.css", `${artifact}/layout`], takes: 3000, step: "theme" },

      { kind: "say", text: pick(["Now the parts every page shares.", "Next, what all the pages have in common.", "Now the pieces I'll use on every page."]), takes: 450 },
      { kind: "write", text: "components/rendered/FloatingBar.tsx", note: "the menu", takes: 420 },
      { kind: "write", text: "components/rendered/Mark.tsx", note: "logo tiles", takes: 220 },
      { kind: "write", text: "components/rendered/Content.tsx", note: edits === 0 ? "all the text" : `with your ${yoursOf(edits)}`, takes: 340 },
      { kind: "write", text: "src/layouts/Rendered.astro", takes: 220 },

      { kind: "say", text: `You started this from ${name}, so I'll do that one first.${phone ? " You're on a phone, so I'll look at it in that size." : ""} This is what the sketch turns into:`, takes: 1100 },
      ...turns,
      { kind: "write", text: PAGE_FILES[kind], gets: [...ask(["*"]), ...(kind === "caseStudy" ? others(kind) : [])], takes: 560 },

      { kind: "say", text: pick(["The other pages follow the same rules.", "That works. The other pages get the same treatment.", "Good. Now the rest of the pages, in the same way."]), takes: 450 },
      ...(Object.keys(PAGE_FILES) as PageKind[])
        .filter((other) => other !== kind)
        .map((other, i): BuildLine => ({ kind: "write", text: PAGE_FILES[other], gets: others(other), takes: [280, 200, 320, 180][i] })),

      { kind: "say", text: pick(["Checking my work before I build it.", "Before I build it, let me check what I made.", "Let me look for mistakes first."]), takes: 500 },
      { kind: "run", text: checks[0], note: "0 errors", takes: 1100 },
      // One mistake a build, or it looks careless. It is in the stylesheet from the start, so the preview has it too.
      { kind: "run", text: checks[1], failed: true, gets: ["checks/1"], takes: 650, step: "mistake" },
      { kind: "say", text: FINDING, takes: 1300 },
      { kind: "edit", text: css, gets: ["patches/1"], takes: 420 },
      { kind: "run", text: checks[1], gets: ["checks/2"], takes: 480 },
      { kind: "run", text: "astro build", note: `${plan.pages.length} pages`, takes: 1500 },

      { kind: "done", text: "Your site is ready.", takes: 0 },
    ],
    run.random,
    REST
  );
}

/**
 * Tokens in the files it reads and writes, four characters to one. A page counts with its component. The answers of the API
 * have these as their `usage`. `bun test` checks them against the files, someone who works with agents knows what a file costs.
 */
export const FILE_TOKENS: Record<string, number> = {
  [SOURCES.home]: 1400,
  [SOURCES.work]: 8900,
  [SOURCES.about]: 600,
  [SOURCES.contact]: 160,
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

/** What a line costs when no answer says it. */
function tokensOf(line: BuildLine) {
  // It thinks before it speaks.
  if (line.kind === "say") return line.text.length;
  if (line.text === "your canvas") return 2400;
  if (line.kind === "read" || line.kind === "write") return FILE_TOKENS[line.text] ?? 0;
  return line.kind === "prompt" ? 1200 : line.kind === "done" ? 0 : 90;
}

/** Uneven timing, as work is, that still adds up to a length worth waiting for. */
function pace(lines: BuildLine[], random: (() => number) | undefined, [least, most]: number[]): BuildLine[] {
  const raw = lines.map((line) => line.takes * (random ? 0.65 + random() * 0.7 + (random() > 0.93 ? 0.8 : 0) : 1));
  const sum = raw.reduce((total, t) => total + t, 0);
  const scale = Math.min(most, Math.max(least, sum)) / sum;
  return lines.map((line, i) => ({
    ...line,
    ...(line.gets?.length ? {} : { gets: undefined }),
    takes: line.takes === 0 ? 0 : Math.max(60, Math.round(raw[i] * scale)),
    tokens: Math.round(tokensOf(line) * (random ? 0.95 + random() * 0.1 : 1)),
  }));
}

/** Lines that appear when the visitor stops a build. */
export const STOP_LINES: BuildLine[] = [
  { kind: "prompt", text: "Stop", takes: 450 },
  { kind: "say", text: "Stopping. I'll clear away the unfinished files.", takes: 700 },
  { kind: "run", text: "git restore .", note: "clean", takes: 550 },
  { kind: "stopped", text: "Stopped. Your sketch and your edits are untouched.", takes: 0 },
];

/** And when an answer never came. */
export const LOST_LINES: BuildLine[] = [
  { kind: "say", text: "I lost the connection, and trying again did not help.", takes: 900 },
  { kind: "stopped", text: "Stopped. Nothing was changed. Try again when you are back online.", takes: 0 },
];
