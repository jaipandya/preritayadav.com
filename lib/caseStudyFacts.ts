import type { CaseStudy } from "./buildLog";
import { caseStudySections } from "./caseStudySections";
import { getWorkBySlug } from "./workData";

/** What the fake build says about a case study, counted from the sections its finished page shows. */
export function caseStudyFacts(slug: string): CaseStudy | undefined {
  const work = getWorkBySlug(slug);
  if (!work) return undefined;
  const facts = { company: work.company, screenshots: 0, processSteps: 0 };
  for (const section of caseStudySections(work)) {
    if (section.kind === "gallery") facts.screenshots = section.images.length;
    if (section.kind === "process") facts.processSteps = section.steps.length;
  }
  return facts;
}
