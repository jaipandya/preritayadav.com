# The styles of the built site

Pressing **Build** on the sketch makes a finished site. Every build picks one of six styles, so it looks as if the agent designs the site anew each time. The HTML and the words are the same in all of them, including what the visitor changed on the sketch. Only the CSS differs, in the spirit of the CSS Zen Garden.

To look at one in `bun dev`, add `?style=` to any built page: `/rendered/work/fitpass-partner-app?style=night`. Without it, `bun dev` shows the style of your last build.

| Style | Idea | Fonts | File |
| --- | --- | --- | --- |
| `quiet` | The original: one narrow column, see `docs/rendered-design.md` | Geist, Geist Mono | `src/styles/rendered.css` |
| `soft` | A stack of big round cards, each in the colour of its project | Onest | `src/styles/built/soft.css` |
| `editorial` | A magazine: one light serif, rules, section titles in the margin | Newsreader | `src/styles/built/editorial.css` |
| `blocks` | Flat bands from edge to edge, very wide black type | Archivo | `src/styles/built/blocks.css` |
| `night` | Dark plum, and the screens are the light | Instrument Sans | `src/styles/built/night.css` |
| `blush` | A small book in two inks, pink and oxblood | Young Serif, Figtree | `src/styles/built/blush.css` |

## How a style is chosen

`lib/builtStyles.ts`. A build gets a style this browser has not had yet. After all six, it starts over, never with the one that is on. Someone who built the site before there were styles has seen `quiet`.

- `runBuild` picks the style and gives it to the log (`lib/buildLog.ts`), so the agent talks about the one it is making.
- It is saved when the build finishes (`markBuilt`), so a stopped build changes nothing. Keys: `prerita-build-style` (the one that is on) and `prerita-build-styles-seen`.
- `lib/gateHead.ts` puts `data-style` on `<html>` before anything is painted, on every page load and page change. `quiet` has no attribute. The gate ("not built yet") has no style either.

## How the CSS is split

Every built page loads two files itself (`src/layouts/Rendered.astro`):

- `src/styles/built/base.css`: the reset, erased text and the skip link.
- `src/styles/built/gate.css`: the "not built yet" screen.

The style comes with a build, as one stylesheet (`sheets` in `lib/builtSite/files.tsx`):

- `quiet` is `src/styles/rendered.css`.
- The other five are `src/styles/built/skeleton.css` (the layout they start from, and the colours of each project: `--p-bg`, `--p-fg`, `--p-dim`, `--p-key`) and then their own file, each inside `html[data-style="…"]`. Every font is declared, and the browser downloads only the ones the page uses. A small script in the layout starts the main font of the style early.

## Rules

- **A style is CSS only.** If it needs something in the HTML, add it for all styles and hide it where it does not belong (`HeroArt`, `WorkPreview` and the captions of the screenshots work like that).
- **Text can be any length, or gone.** Visitors edit it. `Headline` sets `data-length` (short, medium, long, longest) for sizes that fit, and `:empty` hides what was erased.
- **Screenshots are never tinted or cropped in a case study.** The slides have a flat background, which is `--p-bg` of the project, so a band or card around them has no visible edge. On phones the caption in the slide is too small to read, so `.r-figure-caption` shows it as text.
- **Projects without screenshots** show their pencil drawing.
- One scale of corner sizes per style, contrast of at least 4.5 for text, no em dashes.

## A new project

Add its colours at the end of `skeleton.css`, its band in `blocks.css`, its glow in `night.css`, and its picture for the cards with `scripts/generate-work-previews.ts`. Without them it gets neutral colours and still works.

`after` on an item of `atAGlanceImages` (`lib/workData.ts`) puts that screenshot after a section of the text, in every style.

## A new style

1. Add the id to `STYLE_IDS`, a file in `src/styles/built/`, its place in `SHEETS` (`lib/builtSite/files.tsx`), and one or two unused letters in `VARIANTS` (`lib/builtSite/routes.ts`). Then put the new rules in `public/_redirects`: `bun test` shows them when they are missing.
2. Add its fonts in `astro.config.ts` and its main font in `mainFonts` in the layout.
3. Write its story in `lib/buildLogStyles.ts`: the idea, the choices, what each part of the sketch becomes, and a true contrast mistake. Give the note its headline in `specimens` (`lib/noteContent.ts`). `bun test` checks fonts, sizes and ratios against the CSS.
4. Look at the home, work, about, contact and case study pages on a phone, a laptop and a wide screen, with long, erased and deleted content.

## The build

No model is called and nothing the visitor does is sent anywhere. What is real: the build asks an API for everything, and the page is put together from the answers. Before a build, `/rendered` has no page in it. Someone who opens the network tab sees a run with its own ID, a plan, a stylesheet, sections, checks and a patch, and they are what the page is made of.

### The API

Static files, made with the site (`lib/builtSite/files.tsx`, served by `src/pages/api/v1/store/[...file].ts`). Rules in `public/_redirects` lead the address of every run to them, so no code runs for a request and it costs nothing. The addresses and rules are in `lib/builtSite/routes.ts`, the shape of the answers in `lib/builtSite/api.ts`.

| Address, after `/api/v1/runs/{id}/` | What it is |
| --- | --- |
| `context/{page}` | The words of a page per section, and its facts |
| `plan` | The idea, the choices, what each part becomes, and what will be checked. Not what that finds: it is in `checks/1` |
| `artifacts/styles/{style}-{letter}` | The stylesheet, **with the mistake in it** |
| `artifacts/pages/{page}/layout` and `/sections/{section}` | The page the visitor is on, piece by piece |
| `artifacts/pages/{page}` | The other pages, whole |
| `checks/1`, `patches/1`, `checks/2` | The mistake, the lines that change, and the check that passes |

- The first letter of an ID says which style and which mistake it is (`VARIANTS`). The rest is random.
- Every answer is the same for everybody. It never has a run ID, a time or a visitor's words in it.
- `public/_headers` keeps answers from being stored (`no-store`) and out of search engines.
- In `bun dev` there is no `_redirects`: `scripts/api-plugin.ts` does the same, and the files are made again for each request, so an edit shows up.

### The script

- **The log** is `openingLines` and `buildLines` in `lib/buildLog.ts`. `gets` is what a line asks for, and the line is not over before the answer is there. The rest of the lines are written from the plan once it has come. The wording, the pace and the mistake vary. It takes 19 to 23 seconds, longer on a slow connection.
- **When an answer does not come** it asks once more, then stops and says so. Stopping, or losing the connection, changes nothing: the site from before stays.
- **It reacts to the visitor** (`lib/buildVisitor.ts`): it quotes words they typed, notices what they deleted or drew, knows a phone, and remembers which style they had last. All of it is read from their own browser.
- **The mistakes** (`contrast` and `slip` in `lib/buildLogStyles.ts`) are real: each `slip` happened while the styles were made, and the ratios are counted from the colours. The mistake is in the stylesheet and on the page in the preview until the patch is applied.
- **The preview** (`components/build/BuildPreview.tsx`, `lib/buildPreview.ts`) shows what has come back so far: the plain words, then the first choices of the plan on them, then the stylesheet with a draft of each section, until its own answer is there. It is a frame without scripts. With edits, the sections are made in the browser (`lib/builtSite/edited.ts`), so what the visitor typed is in the preview and never leaves.

### The finished site

- It is kept in `localStorage` (`lib/builtSite/store.ts`): the stylesheet, one entry per page and which run made them. About 180 KB.
- The page at `/rendered/...` is a shell (`src/layouts/Rendered.astro`). `fillShell` in the head script (`lib/gateHead.ts`) puts the kept page and stylesheet in it before anything is painted, and `components/rendered/mountPage.ts` lets React take over, which puts in the visitor's edits.
- `data-revision` on the shell changes with the content or the CSS. A copy with another revision, or none (someone who built before pages were kept, or without room), is quietly asked for again.
- What is kept is the HTML as it came. The visitor's words are added by React as text, never as HTML. Keep it that way: `tests/browser.test.ts` puts code in the text fields and checks that it stays text.

## The note

`/api`, and every run opened as a page, shows a note from Prerita to whoever looked behind the build (`src/pages/api.astro`, `components/note/`, `src/styles/note.css`). Nothing links to it. The last line of every answer, the end of the stylesheet and a header lead there. It is `noindex` and not in the sitemap.

- **All of its words are in `lib/noteContent.ts`**, in Prerita's voice. She decides what it says.
- The lines over the headline, the distances and the chart are measured on the spot: from the font, and from the visitor's own last build (`prerita-last-run`, only in their browser).
- Text below the headline stands on a grid of 8px (`components/note/measure.ts`). Keep heights, line heights and margins in multiples of 8. `tests/browser.test.ts` checks it.

When you rename a class that `shows` uses, or change a line that `contrast` or `slip` names, change it there too. `tests/builtSite.test.ts` plays every build against the real files, and `tests/buildLog.test.ts` checks that what it says is true.
