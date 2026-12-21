/**
 * Desktop radar-horizon display from StampLayerSettings and HorizonPanel.
 * The color starts red. Width choices are 1–8 and the LView width starts at 1.
 */

export const HORIZON_WIDTHS = [1, 2, 3, 4, 5, 6, 7, 8];
export const DEFAULT_HORIZON_COLOR = '#ff0000';
export const DEFAULT_HORIZON_WIDTH = 1;

export function defaultHorizonStyle() {
  return {
    color: DEFAULT_HORIZON_COLOR,
    width: DEFAULT_HORIZON_WIDTH
  };
}

export function normalizeHorizonColor(value, fallback = DEFAULT_HORIZON_COLOR) {
  const s = String(value ?? '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  return fallback;
}

export function normalizeHorizonWidth(value, fallback = DEFAULT_HORIZON_WIDTH) {
  const n = typeof value === 'string' ? Number(value.trim()) : Number(value);
  if (!Number.isInteger(n) || !HORIZON_WIDTHS.includes(n)) return fallback;
  return n;
}
