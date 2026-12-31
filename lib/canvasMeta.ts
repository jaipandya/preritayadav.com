import type { AnyShape } from "@/lib/canvas";

export type ComponentType =
  | "project-card"
  | "browser-frame"
  | "button"
  | "annotation"
  | "team-avatars"
  | "skill-icon"
  | "image-placeholder"
  | "blog-card"
  | "company-logos"
  | "outside-work-card"
  | "contact-me";

export type ShapeMeta = {
  componentType: ComponentType;
  variationId: string;
  href?: string;
  source?: string;
  label?: string;
};

export function getShapeMeta(shape: Pick<AnyShape, "meta">): ShapeMeta | null {
  const meta = shape.meta as Record<string, unknown>;
  if (!meta || typeof meta.componentType !== "string") return null;
  return meta as unknown as ShapeMeta;
}

const LINKS = new Set(["http:", "https:", "mailto:"]);

/**
 * Where a shape leads, or null. A shape can come from anywhere (pasted, or changed in the browser's storage), so a link that
 * would run a script instead of opening a page does not count. Always go through here, never read `meta.href` yourself.
 */
export function getHref(shape: Pick<AnyShape, "meta">): string | null {
  const href: unknown = getShapeMeta(shape)?.href;
  if (typeof href !== "string" || !href) return null;
  // The base is only there to read links to our own pages, which have no address in front.
  return URL.canParse(href, "https://preritayadav.com") && LINKS.has(new URL(href, "https://preritayadav.com").protocol) ? href : null;
}

export const isNavigable = (shape: Pick<AnyShape, "meta">): boolean => getHref(shape) !== null;
