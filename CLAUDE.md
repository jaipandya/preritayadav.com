# CLAUDE.md

## Who you are helping

The owner of this site is a product designer, not a developer. She edits and publishes it with your help, and `README.md` is her guide. A developer also works here. Unless the person clearly talks code, assume you are helping the designer:

- Do the technical steps yourself. Do not hand over commands to run, unless it is a sign in only she can do. Then say exactly what to click.
- Explain in plain words, in terms of pages, text and pictures. No jargon, and no code unless asked.
- **Before a change:** if there is no unsaved work, get the latest version (`git checkout main`, `git pull`, `bun install`). If there is unsaved work, say so and ask what to do with it. Never throw it away.
- **After a change:** start `bun dev`, give the link to the page that changed and say what to look for. Mention that a canvas she has edited keeps her own version until she presses Reset.
- **Publishing needs a clear yes** in this conversation, after she has seen the change. "Looks good" about a preview is not a request to publish: ask. Then run `bun run check && bun run lint && bun test`, commit, `git push`, and `bun run deploy`. Open the live page to check that the change is there, and only then say it is live.
- If a check fails, nothing was published. Say so first, then fix it. Never skip a check or a test to get something out.
- **To undo:** offer to put the last good version back. Use a new commit (`git revert`) and publish again. Never rewrite history or force push.
- Do not change the domain, DNS, email or Cloudflare settings as part of a content change. Those need their own clear request.
- When she adds a picture or a case study, ask for alt text or suggest it, and check how it looks on a phone too.

`docs/deploying.md` has the exact commands and the setup for a new computer. `docs/technical.md` is the technical overview.

## Package Manager

Always use `bun` instead of `npm`, `yarn`, or `pnpm` for all operations (install, run, build, etc.).

## Copywriting Rules

**Never use em dashes (—) in any copy.** This applies to all user-facing text: content modules in `lib/`, case study data, page metadata, sr-only HTML, markdown endpoints, and any new strings you write. Rewrite the sentence instead, using a period, comma, colon, parentheses, or "and"/"but" as fits. Do not swap in a spaced en dash or double hyphen as a workaround.

## Architecture Principles

### Canvas engine

The sketch canvas is Quickdraw (`@quickdrawjs/core`, MIT) with the site's own layer in `lib/canvas/` for custom HTML shapes, the browse tool, editing and saving. Import canvas APIs from `@/lib/canvas`, never from Quickdraw directly (except the `Store` in the persistence hook). How it fits together, and the Quickdraw internals it overrides, is in `docs/canvas.md`. Do not add tldraw back: it needs a license key in production.

### Prerita's cursor

A second cursor works on the sketch pages (`lib/cursor/`, `components/cursor/`, described with its state chart in `docs/prerita-cursor.md`). Its changes are previews (`Editor.setPreview`) and never reach the store, undo, saving or Build. Everything it says is in `lib/cursorContent.ts`. It finds shapes by `variationId`, so when you rename or remove one, or move things on a page, update the acts that use it and play them with `/?rehearse` in `bun dev`. What she does when the visitor changes the page is the table in `lib/cursor/answers.ts`; her games are in `lib/cursor/game.ts`. When you change a table there, paste its chart into the doc (`bun test` checks it). Never let it claim to be Prerita live.

### Reuse before creating

Always check for existing shared hooks, helpers, and components before writing new code. Build on top of what already exists:

- **Shape interaction hooks** — `lib/useShapeInteraction.ts` exports `useShapeHover` (browse-only hover/press tracking) and `useFocusOnEdit` (auto-focus on edit). Use these in any new shape that needs hover effects or inline editing.
- **Link detection** — Always use `isNavigable(shape)` from `lib/canvasMeta.ts` to check if a shape has a link. Never check `shape.meta.href` inline.
- **Layout helpers** — `lib/layoutHelpers.ts` exports `CANVAS_W`, `LEFT_PAD`, `centerCamera`, and `createBackButton`. Use these in all layout creators instead of duplicating constants or boilerplate.
- **Page layouts**: `src/layouts/Sketch.astro` gives every canvas page its accessible nav, sr-only semantic HTML article and canvas. `src/layouts/Rendered.astro` does the same for rendered pages. Both use `Base.astro` (head, SEO tags). Use them for any new page instead of assembling the pieces manually.
- **React on a page**: a page's React part is an island (`components/canvas/pages/*Canvas.tsx`, `components/rendered/pages/*Page.tsx`). Wrap its root in `components/ui/Island.tsx`, and use `usePathname` and `navigate` from `lib/navigation.ts`.
- **Colours**: the sketch site takes its colours from `lib/colors.ts`, the rendered site from the variables in its stylesheets. Do not type a colour value in a component.
- **Drawings**: the pencil drawings are listed in `lib/drawings.ts` and shown with `components/shapes/Drawing.tsx`. A new project needs one in the same hand (soft pencil with a little burnt orange, on white). Add it with `bun scripts/prepare-drawing.ts <file> <name>`.
- **Images**: use `components/ui/Img.tsx` for `<img>`. It picks a size made by `scripts/generate-images.ts`.

### Single source of truth for page content

All page text content lives in shared data modules under `lib/`:

- `lib/landingContent.ts` — hero, blog posts, design principles, skills, testimonial, footer
- `lib/aboutContent.ts` — title, paragraphs, outro, footer text, illustration placement
- `lib/contactContent.ts` — title, subtitle, email, social links
- `lib/workListingContent.ts` — headings and subtitles for the work listing page
- `lib/workData.ts` — all work/project case study content (already existed)
- `lib/workPageContent.ts` — default labels of a case study page (headings, Role/Duration/Tools, buttons)

Both the **canvas layout creators** (`lib/create*Layout.ts`) and the **semantic HTML layers** (in each `src/pages/*.astro`) import from these modules. This ensures crawlers, screen readers, and the visual canvas all render the same content.

**When adding or changing content:**
1. Edit the relevant content module in `lib/` — never hardcode text in a layout creator or page component.
2. Both the canvas and the hidden HTML will automatically pick up the change.
3. If adding a new page, create a content module first, then wire it into both the layout creator and the page's sr-only `<article>`.

### Content overrides (WIP edits reach the rendered site)

Text edited on the WIP canvas is carried to the rendered site (same browser only) through `lib/contentOverrides.ts`. Details, the key schema and how the rendered site is wired are in `docs/content-overrides.md`.

- Every text shape a layout creator makes from a content module must bind its text with `withContent(meta, bind(key, value, opts))`. Bullet lists use `bindList` on the heading and every item. Keys mirror the field path in the content module (`work.<slug>.overview`, `about.outro`).
- A shape that stands for a whole rendered item (a card, row or image) gets `withItem(meta, itemIds.x(...))`, and the rendered page wraps that item in `ContentItem` with the same id. Bind its text with `noErase: true` when the field is shared with another shape or page. Deleting the shape then hides the item instead of blanking shared text. See `docs/content-overrides.md`.
- Anything a user can edit on the canvas must have a content-module field and a binding, including labels and button text. If it has no field, add one to a `lib/*Content.ts` module.
- Do not put editable decoration in a shape (like a label plus value in one text). Use separate shapes.
- When a layout creator changes shape structure, bump that page's layout version (`layoutVersion` in `workData.ts`, or the `-vN` page key on static pages).
- Run `bun test` after changing layout creators, bindings or `lib/contentOverrides.ts`.
- New rendered-site copy must come from `lib/` and be shown through the `components/rendered/Content.tsx` components (`Content`, `ContentParagraphs`, `ContentList`, ...), inside the `ContentGate` (see the doc). Case study headings come from `lib/caseStudySections.ts`, which must match the canvas labels per layout format (`bun test` checks it). The rendered design is described in `docs/rendered-design.md`.

### The built site has six styles

Every fake build picks one of six looks for `/rendered` (`lib/builtStyles.ts`). The HTML and words are the same in all, only the CSS differs: `src/styles/rendered.css` is `quiet`, the others are in `src/styles/built/`. `/rendered/*` is an empty shell: a build asks a static API (`lib/builtSite/`, rules in `public/_redirects`) for the stylesheet and pages and keeps them in the browser. What a visitor typed never goes into that HTML or a request. See one with `?style=soft|editorial|blocks|night|blush` in `bun dev`. After changing the HTML, a class or the content of a rendered page, look at it in every style, on a phone too. A new project needs its colours in `skeleton.css`, `blocks.css` and `night.css`. How it works and how to add a style is in `docs/built-styles.md`. The hidden note at `/api` speaks as Prerita: its words are in `lib/noteContent.ts`, and she approves changes to them.

### Fake build log stays in sync with /rendered

The "build agent" log shown when switching to the rendered site (`buildLines` in `lib/buildLog.ts`) narrates how `/rendered` was built: content counts, layout and design tokens (column width, fonts, colours), components, pages, and what each part of the sketch turns into on the page the visitor is on. What it says about each style is in `lib/buildLogStyles.ts`. The preview beside the log is the real page, filled in by the log lines (`step` and `shows`, see `docs/built-styles.md`), so a class or part of a page that you rename must be renamed there too. It must not drift from what `/rendered` actually is.

Update it when a change to `/rendered` (or the content it reads) makes a line wrong or adds or changes something major. Examples: a work item, page, route or component is added or removed (counts, the files it writes), the typeface or colour tokens change, the layout or navigation pattern changes. Skip it for small tweaks (spacing, copy edits, bug fixes) that no log line refers to. When you edit it, follow the copywriting rules (no em dashes) and check the numbers against the code, not memory. `tests/buildLog.test.ts` checks the counts, colours, files and pages.

### SEO

The canvas site is the one search engines index; `/rendered/*`, `/api/*`, `/md/*`, `/blog/*` and `/meta/*` are `noindex`. Every new public page needs `pageMetadata` from `lib/seo.ts`, an entry in `shareImages` (`lib/og/shareImages.tsx`) and an entry in `src/pages/sitemap.xml.ts`. Details and the Search Console steps are in `docs/seo.md`.

**Keep SEO in sync with structure.** SEO depends on routes, layouts and content shapes, so when you change any of them, update the SEO pieces in the same change and `docs/seo.md` if the description is now wrong. Check these:
- A page or route is added, removed, renamed or moved: its `pageMetadata` and canonical path, share image, sitemap entry and the JSON-LD for it (`Person` in `Base.astro`, `ProfilePage` on `/about`, `ItemList` on `/work`, `CreativeWork` and `BreadcrumbList` on case studies).
- Work data changes: a case study is added, archived or has its slug, title, tagline or `atAGlanceImages` changed. The sitemap, the case study JSON-LD (`workImageUrls` in `lib/seo.ts`) and the `/work` `ItemList` read from `workData.ts`. A slug only exists if `getStaticPaths` lists it.
- The page layout or the sr-only article changes: crawlers read that HTML, so it must still hold the page's `h1`, headings and text from the content modules.
- Robots, hosts or the rendered site change: `/rendered/*` stays `noindex, follow` with no canonical, and the site has one public address (`workersDev` and `previewUrls` stay off in `cloudflare.config.ts`). The site has no code that runs per request, which keeps hosting free. Do not add any when a rule in `public/_headers` or `public/_redirects`, or a file made at build time, will do (`docs/hosting.md`).
- After such a change, run `bun run build && bun run preview`, then `SITE_URL=http://localhost:4330 bun test tests/site.test.ts tests/browser.test.ts`.

### Component decomposition

When building or modifying features, keep components small and focused. Extract shared logic into hooks (`lib/`) and shared UI into components (`components/`). If you find yourself copying code between shape utils or layout creators, extract it into a shared module first.

### Markdown endpoints are pre-rendered at build time

`/about.md`, `/work/<slug>.md` and so on are made by `src/pages/[...path].md.ts` on every `bun run build`, from the content modules. `/md/*` is another address for the same files (`public/_redirects`).

**When adding a new top-level markdown path** (e.g. `/blog.md`): update both `generateMarkdownForPath` in `lib/markdownGenerators.ts` and `getStaticPaths` in `src/pages/[...path].md.ts`. Work slug paths are enumerated automatically from `workData.ts`, so adding a new case study needs no route changes.
