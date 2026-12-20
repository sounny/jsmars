/**
 * Desktop contour base from ContourStageSettings.
 * Contours fall on base, base + step, base + 2*step, and so on.
 * The desktop default base is 0. The step stays a positive interval.
 */

export const DEFAULT_CONTOUR_BASE = 0;

/**
 * @param {string|number} value
 * @param {number} [fallback]
 * @returns {number}
 */
export function parseContourBase(value, fallback = DEFAULT_CONTOUR_BASE) {
  if (typeof value === 'string' && value.trim() === '') return fallback;
  const n = typeof value === 'number' ? value : Number(String(value ?? '').trim());
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Bin index used to find contour edges. Adjacent bins that differ are a line.
 * @param {number} elevation
 * @param {number} base
 * @param {number} step
 * @returns {number|null}
 */
export function contourBin(elevation, base, step) {
  if (!(step > 0) || !Number.isFinite(elevation) || !Number.isFinite(base)) return null;
  return Math.floor((elevation - base) / step);
}
