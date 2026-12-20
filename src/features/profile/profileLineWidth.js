/**
 * Desktop profile line width from ProfileSettings / ProfileLView.
 *
 * The combo offers integers 1 through 10. The default selection is index 1,
 * which is width 2, matching ProfileLView.STROKE_WIDTH. The stroke is a
 * screen-pixel width (the desktop view divides by pixels-per-degree only
 * because it paints in world coordinates).
 */

export const PROFILE_LINE_WIDTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const DEFAULT_PROFILE_LINE_WIDTH = 2;

/**
 * Snap a profile stroke onto the desktop 1–10 pixel choices.
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeProfileLineWidth(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_PROFILE_LINE_WIDTH;
  const snapped = Math.round(n);
  if (snapped < 1) return 1;
  if (snapped > 10) return 10;
  return snapped;
}
