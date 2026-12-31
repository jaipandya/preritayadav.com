import type { APIRoute } from "astro";
import { builtFiles } from "@/lib/builtSite/files";

/** The static files behind `/api/v1/runs/...` (lib/builtSite/routes.ts). */
export async function getStaticPaths() {
  const { files } = await builtFiles();
  return [...files].map(([file, body]) => ({ params: { file }, props: { body } }));
}

export const GET: APIRoute = ({ params, props }) =>
  new Response(props.body, { headers: { "Content-Type": params.file!.endsWith(".css") ? "text/css; charset=utf-8" : "application/json" } });
