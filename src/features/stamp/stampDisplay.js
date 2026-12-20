/**
 * Desktop stamp outline settings from StampLayerSettings and SettingsFocusPanel.
 * The outline and fill start as Color.blue.darker() (#0000b2). Fill alpha
 * starts at 0, so footprints are outlines until the user raises the alpha.
 * Hiding outlines leaves the fill in place.
 */

export const DEFAULT_STAMP_OUTLINE_COLOR = '#0000b2';
export const DEFAULT_STAMP_FILL_COLOR = '#0000b2';
export const DEFAULT_STAMP_FILL_ALPHA = 0;
export const DEFAULT_STAMP_HIDE_OUTLINES = false;

export function normalizeStampColor(value, fallback) {
  const text = String(value || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(text) ? text.toLowerCase() : fallback;
}

export function normalizeStampAlpha(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return DEFAULT_STAMP_FILL_ALPHA;
  return Math.min(255, Math.max(0, n));
}
