/** Plain text copy of every public page, for people and AI agents: /about.md, /work/<slug>.md, and /index.md for the home page. */
import type { APIRoute, GetStaticPaths } from "astro";
import { generateMarkdownForPath } from "@/lib/markdownGenerators";
import { workItems } from "@/lib/workData";

export const getStaticPaths = (() =>
  ["index", "about", "contact", "work", ...workItems.map((item) => `work/${item.slug}`)].map((path) => ({ params: { path } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const markdown = generateMarkdownForPath(params.path!);
  if (!markdown) throw new Error(`No markdown for /${params.path}`);
  return new Response(markdown, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
