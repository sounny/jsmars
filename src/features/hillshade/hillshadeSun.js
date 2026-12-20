/**
 * Desktop shade-stage sun angles from ShadeStageSettings.
 * Azimuth defaults to 45 degrees and is clamped to 0–360.
 * Elevation defaults to 25 degrees and is clamped to 0–90.
 * A blank or non-numeric entry keeps the previous angle.
 */

export const DEFAULT_HILLSHADE_AZIMUTH = 45;
export const DEFAULT_HILLSHADE_ELEVATION = 25;

export function normalizeHillshadeAzimuth(value, fallback = DEFAULT_HILLSHADE_AZIMUTH) {
  return clampHillshadeAngle(value, 0, 360, fallback);
}

export function normalizeHillshadeElevation(value, fallback = DEFAULT_HILLSHADE_ELEVATION) {
  return clampHillshadeAngle(value, 0, 90, fallback);
}

function clampHillshadeAngle(value, min, max, fallback) {
  if (typeof value === 'string' && value.trim() === '') return fallback;
  const n = Number(typeof value === 'string' ? value.trim() : value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
