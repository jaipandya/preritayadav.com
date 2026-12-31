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

Loaded in this order by `src/layouts/Rendered.astro`:

1. `src/styles/built/base.css`: the reset, erased text, the skip link and the gate. Every style has it.
2. `src/styles/rendered.css`: `quiet`, only when there is no `data-style`.
3. `src/styles/built/skeleton.css`: the layout the other five start from, and the colours of each project (`--p-bg`, `--p-fg`, `--p-dim`, `--p-key`).
4. One file per style, each inside `html[data-style="…"]`.

All of it is one stylesheet of about 17 KB (compressed), and only the built pages load it. Every font is declared, and the browser downloads only the ones the page uses. A small script in the layout starts the main font of the style early.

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

1. Add the id to `STYLE_IDS`, and a file in `src/styles/built/` imported in `src/layouts/Rendered.astro`.
2. Add its fonts in `astro.config.ts` and its main font in `mainFonts` in the layout.
3. Write its story in `lib/buildLogStyles.ts`: the idea, the choices, what each part of the sketch becomes, and a true contrast mistake. `bun test` checks fonts, sizes and ratios against the CSS.
4. Look at the home, work, about, contact and case study pages on a phone, a laptop and a wide screen, with long, erased and deleted content.

## The build that shows it

The build is not real. No model is called and nothing is sent anywhere: every page and style is made ahead of time, and the build window plays a script. It should still feel like watching an agent work, so all it says has to be true of the page it ends in.

- **The log** is `buildLines` in `lib/buildLog.ts`, with what it says about each style in `lib/buildLogStyles.ts`. The wording, the pace and the mistake it makes vary, so no two builds are the same. A build takes 19 to 23 seconds.
- **It reacts to the visitor** (`lib/buildVisitor.ts`): it quotes words they typed, notices what they deleted or drew, knows a phone, and remembers which style they had last. All of it is read from their own browser.
- **The code it writes** is the top of the real stylesheet, loaded when a build starts, with the real number of lines.
- **The mistakes** (`contrast` and `slip`) really happened while the styles were made, or are real contrast numbers. With the contrast one, the weak colour is in the code it writes and on the page in the preview until the agent fixes it.
- **The preview** (`components/build/BuildPreview.tsx`) is the finished page of the sketch page the visitor is on, with their words. Its HTML is fetched and put in an empty frame without scripts, because `public/_headers` does not allow the site inside a frame. `lib/buildPreview.ts` holds back what the agent has not come to yet: words, layout, typeface, colours, menu, then each part. A log line says what it changes with `step` or `shows` (a selector on the finished page).

When you rename a class that `shows` uses, or change the custom property in `contrast`, change it there too. `tests/buildLog.test.ts` checks the script, and `tests/browser.test.ts` checks that a visitor's words reach the preview.
