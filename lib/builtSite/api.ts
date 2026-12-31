import type { CaseStudy } from "../buildLog";
import type { StyleLog } from "../buildLogStyles";
import type { StyleId } from "../builtStyles";
import type { Patch } from "./patch";

/** What the addresses in ./routes.ts answer with (made in ./files.tsx). */
type Answer = { usage: { input_tokens: number; output_tokens: number }; note: string };

/** GET context/{page}: the words of a page, per section, without any design. */
export type ContextResponse = Answer & { object: "context"; page: string; source: string; sections: string[]; facts: CaseStudy | null; words: Record<string, string> };
/** GET plan: the idea and the choices. What the agent says comes from here. */
export type PlanResponse = Answer & Omit<StyleLog, "contrast" | "slip"> & { object: "plan"; revision: string; style: StyleId; /** Where the stylesheet will be. */ stylesheet: string; pages: string[]; /** What it will check once it is written. What that finds is in `checks/1`. */ checks: string[] };
/** GET artifacts/pages/{page}/layout: the page with a mark where each section goes. */
export type LayoutResponse = Answer & { object: "artifact"; type: "layout"; page: string; html: string };
/** GET artifacts/pages/{page}/sections/{section} */
export type SectionResponse = Answer & { object: "artifact"; type: "section"; page: string; section: string; html: string };
/** GET artifacts/pages/{page} */
export type PageResponse = Answer & { object: "artifact"; type: "page"; page: string; file: string; html: string };
/** GET checks/{n} */
export type CheckResponse = Answer & {
  object: "check";
  status: "passed" | "failed";
  summary: string;
  findings: { rule: string; message: string; token?: string; foreground?: string; background?: string; ratio?: number; required?: number }[];
};
/** GET patches/{n} */
export type PatchResponse = Answer & Patch & { object: "patch"; file: string };
