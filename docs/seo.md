# SEO

`/api` (the note) and `/api/*` (what a build asks for) are `noindex` and not in the sitemap.

## Which version is indexed

The canvas site (`/`, `/work`, `/work/<slug>`, `/about`, `/contact`) is the primary version and the only one search engines index. The rendered site (`/rendered/*`, an empty shell until a visitor builds it) is `noindex, follow` so the two never compete as duplicates. `/md/*` (plain text copies) send `X-Robots-Tag: noindex`. The site has no other public address: `workersDev` and `previewUrls` are off in `cloudflare.config.ts`, and `www` redirects. If one is ever turned on, give it `X-Robots-Tag: noindex, nofollow` in `public/_headers`. `/blog/*` and `/meta/*` (internal reference pages) are `noindex`.

## What each page has

- `lib/seo.ts` `pageMetadata({ title, description, path, imageAlt })` gives a page its title, canonical URL, Open Graph and Twitter text. The page passes it to its layout as `meta`, and `src/layouts/Base.astro` writes the tags. Pages that must stay out of search use `unlistedMetadata` (`noindex, follow`, no canonical).
- A share image at `<page>/opengraph-image.png` (1200x630), drawn at build time from `lib/og/shareImages.tsx` with `OgTemplate` (`lib/og/template.tsx`). The template has one font weight: asking for a bolder one makes the renderer thicken the letters itself. The old addresses without `.png` redirect (`public/_redirects`), because saved preview cards point there.
- `src/pages/sitemap.xml.ts` lists the public pages (archived case studies are left out but stay reachable). `src/pages/robots.txt.ts` allows everything and points to the sitemap.
- JSON-LD: `Person` with a portrait on every page (`Base.astro`). A page passes its own through the `jsonLd` prop: `ProfilePage` on `/about`, `ItemList` on `/work`, `CreativeWork` and `BreadcrumbList` on case studies. The builders are in `lib/seo.ts`.
- Case study screenshots are canvas shapes drawn in the browser after load, not `<img>` tags in the HTML. They reach search engines through the images in the sitemap and the `image` array of the `CreativeWork`, both from `workImageUrls` in `lib/seo.ts` (the `atAGlanceImages` of the case study).
- Only pages listed by `getStaticPaths` exist. Any other address is a real 404 (`src/pages/404.astro`, status set by `notFoundHandling` in `cloudflare.config.ts`), not a 200 page.

When adding a page: `pageMetadata` in the page, an entry in `shareImages`, a sitemap entry, and check long titles in the image (the template shrinks the title above 22 and 40 characters, and the dashed rail sits under the URL).

## Google Search Console

1. Add a **Domain property** for `preritayadav.com` at search.google.com/search-console and add the TXT record it shows in the DNS settings of the domain. That covers `www` and every protocol. (Alternative: a URL-prefix property verified with the HTML tag. Set `GOOGLE_SITE_VERIFICATION` to the token when building and `Base.astro` adds the meta tag.)
2. Sitemaps, then submit `https://preritayadav.com/sitemap.xml`.
3. URL Inspection: inspect the home page, `/work`, `/about` and a few case studies, then **Request indexing**.
4. Check Pages and Enhancements in a few days for indexing and structured data problems.
5. Optional: add the site to Bing Webmaster Tools (it can import from Search Console).

## Checks before going live

- `curl -s https://preritayadav.com | grep -i robots` shows `index, follow`.
- `https://preritayadav.com/robots.txt` and `/sitemap.xml` load.
- Paste a page URL into the Rich Results Test and a social share debugger (LinkedIn Post Inspector, Facebook Sharing Debugger) to see the preview card. They cache, so use their re-scrape button after changing an image.
