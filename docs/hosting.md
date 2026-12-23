# Hosting

The site is static files on Cloudflare (Workers static assets). There is no Worker code, so no request runs anything, and requests for static files are free and unlimited. Keep it that way: use a rule in `_headers` or `_redirects`, or build the file, before reaching for code that runs per request.

## Files

| File | What it does |
|---|---|
| `cloudflare.config.ts` | Project name, the account that owns the site, clean URLs (`/about` serves `about.html`, `/about/` redirects) and the 404 page |
| `public/_headers` | `noindex` for the `workers.dev` address and the plain text copies, and how long browsers keep files |
| `public/_redirects` | Old share image addresses, and `/md/*` as another address for the `.md` copies |

## Caching

- `/_astro/*` (scripts, styles, fonts of the rendered site) has a content hash in each name, so browsers keep it for good.
- `/_img`, `/fonts`, `/sounds` and `/logos` keep their names when they change. Browsers use their copy for a day, then check in the background. To replace one at once, give it a new name.
- Pages are checked on every visit, so a deploy shows up straight away.

## Images

`scripts/generate-images.ts` runs with every build and dev start. It makes smaller WebP copies in `public/_img` (not in git) and records the width of each original in `lib/imageSizes.json` (in git, `bun test` checks it). Pages and the canvas pick a copy from there.

## Run the built site locally

```bash
bun run build && bun run preview
```

This runs Cloudflare's own server, with the headers and redirects, on http://localhost:4330.

## Deploy

`accountId` in `cloudflare.config.ts` must be the ID of the account that owns the site. Until it is set it holds a placeholder that matches no account. `CLOUDFLARE_ACCOUNT_ID` wins over the config, so check that ID as well. Always check the login first with `bunx cf auth whoami`.

```bash
bun run build
CLOUDFLARE_ACCOUNT_ID=<account id> bunx cf deploy ./dist --dry-run   # what would be uploaded
CLOUDFLARE_ACCOUNT_ID=<account id> bunx cf deploy ./dist
```

Limits on the free plan: 20,000 files and 25 MiB per file. The site has fewer than 500 files.
