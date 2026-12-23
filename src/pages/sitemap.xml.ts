/** The public pages. Archived case studies are left out but stay reachable. */
import type { APIRoute } from "astro";
import { SITE_URL, workImageUrls } from "@/lib/seo";
import { workItems } from "@/lib/workData";

type Entry = { path: string; changefreq: "monthly" | "yearly"; priority: number; images?: string[] };

const entries: Entry[] = [
  { path: "", changefreq: "monthly", priority: 1 },
  { path: "/work", changefreq: "monthly", priority: 0.9 },
  { path: "/about", changefreq: "monthly", priority: 0.7 },
  { path: "/contact", changefreq: "yearly", priority: 0.5 },
  ...workItems
    .filter((item) => !item.archived)
    .map((item): Entry => ({ path: `/work/${item.slug}`, changefreq: "monthly", priority: 0.8, images: workImageUrls(item) })),
];

const url = ({ path, changefreq, priority, images = [] }: Entry) =>
  [
    "<url>",
    `<loc>${SITE_URL}${path}</loc>`,
    ...images.map((image) => `<image:image>\n<image:loc>${image}</image:loc>\n</image:image>`),
    `<changefreq>${changefreq}</changefreq>`,
    `<priority>${priority}</priority>`,
    "</url>",
  ].join("\n");

export const GET: APIRoute = () =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(url).join("\n")}
</urlset>
`,
    { headers: { "Content-Type": "application/xml" } }
  );
