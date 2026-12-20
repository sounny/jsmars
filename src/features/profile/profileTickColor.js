/**
 * Desktop profile-chart tick labels from ThemeChart.
 * Domain and range tick labels start white, at the 12px chart size.
 */

export const DEFAULT_PROFILE_TICK_COLOR = '#ffffff';
export const DEFAULT_PROFILE_TICK_FONT_PX = 12;

export function defaultProfileTickStyle() {
  return {
    domain: DEFAULT_PROFILE_TICK_COLOR,
    range: DEFAULT_PROFILE_TICK_COLOR,
    fontPx: DEFAULT_PROFILE_TICK_FONT_PX
  };
}

export function normalizeProfileTickColor(value, fallback = DEFAULT_PROFILE_TICK_COLOR) {
  const s = String(value ?? '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  return fallback;
}
