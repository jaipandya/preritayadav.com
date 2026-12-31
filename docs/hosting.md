# Hosting

The site is static files on Cloudflare (Workers static assets). There is no Worker code, so no request runs anything, and requests for static files are free and unlimited. Keep it that way: use a rule in `_headers` or `_redirects`, or build the file, before reaching for code that runs per request.

## Files

| File | What it does |
|---|---|
| `cloudflare.config.ts` | Project name, the account that owns the site, clean URLs (`/about` serves `about.html`, `/about/` redirects) and the 404 page |
| `public/_headers` | Security headers, `noindex` for the plain text copies and the API, and how long browsers keep files |
| `public/_redirects` | Old share image addresses, `/md/*` as another address for the `.md` copies, and the addresses of the build API (`docs/built-styles.md`) |

## Caching

- `/_astro/*` (scripts, styles, fonts of the rendered site) has a content hash in each name, so browsers keep it for good.
- `/_img`, `/fonts` and `/logos` keep their names when they change. Browsers use their copy for a day, then check in the background. To replace one at once, give it a new name.
- Pages are checked on every visit, so a deploy shows up straight away.

## Images

`scripts/generate-icons.ts` makes the site's icons (browser tab, iPhone and Android home screens) from one drawing. Run it by hand after changing the drawing, and commit the files. `public/site.webmanifest` names them for Android.

`scripts/generate-images.ts` runs with every build and dev start. It makes smaller WebP copies in `public/_img` (not in git) and records the width of each original in `lib/imageSizes.json` (in git, `bun test` checks it). Pages and the canvas pick a copy from there.

## Run the built site locally

```bash
bun run build && bun run preview
```

This runs Cloudflare's own server, with the headers and redirects, on http://localhost:4330.

## Deploy

See `docs/deploying.md`. The account ID is in the `deploy` script and in `cloudflare.config.ts`, so a login that sees several accounts cannot deploy to the wrong one. It is not a secret.

Limits on the free plan: 20,000 files and 25 MiB per file. The site has about 830 files. A visitor's build asks for about 30 of them, all static, so it is free too.

## Watching the site

- **Checks** (`.github/workflows/checks.yml`): types, lint, unit tests, and the built site in Chrome, on every pull request, or by hand (Actions, Checks, Run workflow). Not on pushes to `main`. They do not deploy.
- **Uptime** (`.github/workflows/uptime.yml`): opens the live pages every hour, on GitHub's free runners. GitHub emails when it fails. GitHub pauses scheduled runs after 60 days without activity in the repository, and emails before it does. Turn it back on under Actions. Cloudflare's own health checks need a paid plan.
- **Visitors**: Cloudflare Web Analytics, free and without cookies. Cloudflare adds its script to the live pages, so it is not in the code and not in local builds.
- **Updates** (`.github/dependabot.yml`): one pull request a week. The checks run on it. Merge it when they pass, then deploy.
- **`main`** cannot be force pushed or deleted. Direct pushes are allowed.
