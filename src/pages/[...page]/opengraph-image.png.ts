import type { APIRoute, GetStaticPaths } from "astro";
import { renderShareImage, shareImages } from "@/lib/og/shareImages";

export const getStaticPaths = (() =>
  Object.keys(shareImages).map((path) => ({ params: { page: path.slice(1) || undefined }, props: { path } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ path: string }> = async ({ props }) =>
  new Response(new Uint8Array(await renderShareImage(props.path)), { headers: { "Content-Type": "image/png" } });
