const FINISHED = /^\/(work(\/[^/]+)?|about|contact)$/;

/** The finished page of a sketch page. Pages that only exist as a sketch (Meta, blog, 404) lead to the finished home page. */
export function renderedPath(sketchPath: string): string {
  return FINISHED.test(sketchPath) ? `/rendered${sketchPath}` : "/rendered";
}
