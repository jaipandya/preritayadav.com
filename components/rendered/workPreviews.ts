/**
 * The picture the built site shows of each project. Made by scripts/generate-work-previews.ts, see-through, so every
 * style puts its own colour behind it. The minimal style only shows them beside the featured projects.
 * `caption` is the index of the case study screenshot whose caption goes under it. `drawing` marks a pencil drawing,
 * for a project without screenshots.
 */
export const PREVIEW_WIDTH = 1170;
export const PREVIEW_HEIGHT = 900;

export const workPreviews: Record<string, { src: string; caption?: number; drawing?: boolean }> = {
  "fitpass-partner-app": { src: "/rendered/generated/preview-fitpass.webp", caption: 0 },
  "abhiloans-onboarding": { src: "/rendered/generated/preview-abhiloans.webp", caption: 2 },
  // Its screens are confidential.
  "ema-persona-chatbot": { src: "/rendered/generated/preview-ema.webp", drawing: true },
  "epic-reading-onboarding": { src: "/rendered/generated/preview-epic.webp", caption: 1 },
  "preritayadav-portfolio": { src: "/rendered/generated/preview-portfolio.webp", drawing: true },
  "super-teacher-fees": { src: "/rendered/generated/preview-superteacher.webp", caption: 0 },
  "zkagi-landing": { src: "/rendered/generated/preview-zkagi.webp", caption: 0 },
  "toppr-mentor-dashboard": { src: "/rendered/generated/preview-toppr.webp", caption: 0 },
  "bird-tab": { src: "/rendered/generated/preview-birdtab.webp", drawing: true },
};
