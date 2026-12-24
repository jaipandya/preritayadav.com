/**
 * Preview of each featured project, shown beside the list on the rendered home page. Made by
 * scripts/generate-work-previews.ts at twice the size it shows. A project without one simply has no preview.
 * `caption` is the index of the case study screenshot whose caption goes under it.
 */
export const PREVIEW_WIDTH = 780;
export const PREVIEW_HEIGHT = 600;

export const workPreviews: Record<string, { src: string; caption?: number }> = {
  "fitpass-partner-app": { src: "/rendered/generated/preview-fitpass.webp", caption: 0 },
  "abhiloans-onboarding": { src: "/rendered/generated/preview-abhiloans.webp", caption: 2 },
  // Its screens are confidential, so it gets the drawing from the sketch.
  "ema-persona-chatbot": { src: "/rendered/generated/preview-ema.webp" },
};
