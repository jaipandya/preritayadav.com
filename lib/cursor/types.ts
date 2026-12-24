import type { ShapePreview, Vec } from "@/lib/canvas";
import type { Director } from "./director";
import type { Memory } from "./memory";
import { getWorkBySlug } from "@/lib/workData";

export type PageKind = "home" | "work" | "case" | "about" | "contact";

/** The page a path is, or null where she does not come (meta pages, blog previews, 404). */
export function pageKind(path: string): PageKind | null {
  if (path === "/") return "home";
  if (path === "/work") return "work";
  if (path === "/about") return "about";
  if (path === "/contact") return "contact";
  const slug = /^\/work\/([^/]+)$/.exec(path)?.[1];
  // An unknown case study shows the 404 page.
  return slug && getWorkBySlug(slug) ? "case" : null;
}

export type ActKind = "scene" | "moment" | "reaction" | "rare";
/** What the visitor did that she can answer. */
export type Trigger = "moved" | "resized" | "drew" | "wrote" | "deleted" | "undid" | "edited" | "idle" | "returned" | "highfive";

/**
 * Something she does. `perform` is the part Prerita can record herself: with a recording in ./takes/<id>.json that
 * plays instead. `after` is the part that depends on the visitor (questions, watching), and always runs.
 */
export type Act = {
  id: string;
  kind: ActKind;
  /** For the rehearsal panel. */
  title: string;
  /** What to do when recording it. */
  brief: string;
  pages: PageKind[] | "any";
  /**
   * The shape everything is placed from, by `variationId`: the first of these that is on the page. "case:title" is the
   * title of the open case study, "visitor" the place where the visitor did something.
   */
  anchor: string | string[];
  trigger?: Trigger;
  when?: (context: { hour: number; day: number; memory: Memory }) => boolean;
  perform: (d: Director) => Promise<void>;
  after?: (d: Director) => Promise<void>;
};

export type Mark = { id: number; points: Vec[]; color: string; width: number; dashed?: boolean; fading?: boolean };
export type Note = { id: number; x: number; y: number; text: string; sticky: boolean };
export type Guest = { name: string; color: string; x: number; y: number; text: string };

/**
 * One moment of a recording: milliseconds from the start, then what happened. Points are measured from the anchor.
 * m move, d press, u release, p a shape changed, s a point of stroke number n, e stroke number n erased,
 * b the speech bubble, n text number n written on the canvas.
 */
export type TakeStep =
  | [number, "m", number, number]
  | [number, "d"]
  | [number, "u"]
  | [number, "p", string, ShapePreview | null]
  | [number, "s", number, number, number]
  | [number, "e", number]
  | [number, "b", string]
  | [number, "n", number, number, number, string];

export type Take = { version: 1; id: string; anchor: string; steps: TakeStep[] };
