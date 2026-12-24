/**
 * Colours of the sketch site. The rendered site has its own in src/styles/rendered.css (`--r-*`), and the build
 * window in components/build/build.css. `ink` and `paper` are also theme colours in src/styles/globals.css.
 */
export const colors = {
  /** Lines and text. */
  ink: "#1a1a1a",
  paper: "#ffffff",
  /** Behind buttons while the mouse is over them. The page around the frame has the same colour. */
  hover: "#f5f5f0",
  /** Behind the tool that is in use. */
  active: "#f0f0f0",
  /** Dashed outline around text while it is edited. */
  editing: "#999999",
  /** Thin lines between parts of the frame. */
  divider: "#e0e0e0",
  /** The hand drawn line above the footer, and between groups of tools. */
  softLine: "#d0d0d0",
  /** Cursors with a name on them (lib/cursor). White text on each passes AA. */
  prerita: "#c2410c",
  you: "#1c5fd4",
  stakeholder: "#7048e8",
  sticky: "#ffe98a",
  /** Her face in the corner. */
  hair: "#4a4644",
  skin: "#f6ece4",
  coffee: "#b08968",
} as const;
