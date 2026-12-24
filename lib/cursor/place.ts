/** Room kept free at the bottom of the canvas, for the toolbar over it. */
const TOOLBAR = 52;
const EDGE = 6;

type Size = { w: number; h: number };

/**
 * Where her name and what she says go, measured from the cursor: under it to the right, moved as far as needed to be on
 * the canvas in full. If it is too large for that, the top left of it shows. Next to the
 * sheet of a game (`sheet`) it does not go over the cursor, because that is where the sheet is.
 */
export function placeTag(cursor: { x: number; y: number }, tag: Size, canvas: Size, talking: boolean, sheet = false) {
  const left = Math.max(EDGE - cursor.x, Math.min(15, canvas.w - EDGE - cursor.x - tag.w));
  const bottom = canvas.h - TOOLBAR;
  // Only a name may slide off with the cursor.
  if (!talking || cursor.y + 17 + tag.h <= bottom) return { left, top: 17 };
  // Over the cursor if it fits there, otherwise wherever there is room.
  const above = !sheet && cursor.y - 8 - tag.h >= EDGE;
  return { left, top: above && cursor.y - 8 <= bottom ? -tag.h - 8 : Math.max(EDGE, bottom - tag.h) - cursor.y };
}
