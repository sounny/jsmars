/**
 * Desktop landing-site display settings from LandingSiteSettings.
 * Sites are filled by default. Fill alpha is 0–255 and defaults to 150.
 * Outline thickness is 1–5 in steps of 0.5 and defaults to 2.
 * Outline style defaults to dashed (style index 1). Axis labels use
 * DecimalFormat "0.##" and switch to meters when the axis is 500 m or less.
 */

export const DEFAULT_LANDING_FILL = true;
export const DEFAULT_LANDING_ALPHA = 150;
export const DEFAULT_LANDING_THICKNESS = 2;
export const DEFAULT_LANDING_STYLE = 'dashed';
export const DEFAULT_LANDING_SHOW_AXES = true;

export function normalizeLandingAlpha(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return DEFAULT_LANDING_ALPHA;
  return Math.min(255, Math.max(0, n));
}

export function normalizeLandingThickness(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_LANDING_THICKNESS;
  const clamped = Math.min(5, Math.max(1, n));
  return Math.round(clamped * 2) / 2;
}

export function normalizeLandingStyle(value) {
  return value === 'solid' ? 'solid' : DEFAULT_LANDING_STYLE;
}

/**
 * Half-even rounding to at most two fraction digits, then strip trailing zeros.
 * @param {number} amount
 * @returns {string}
 */
export function formatLandingNumber(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(8);
  const [whole, frac = ''] = fixed.split('.');
  const digits = `${frac}000`.slice(0, 3);
  let hundredths = (parseInt(whole, 10) * 100) + parseInt(digits.slice(0, 2), 10);
  const next = parseInt(digits[2], 10);
  const hasMore = /[1-9]/.test(frac.slice(3));
  if (next > 5 || (next === 5 && hasMore)) hundredths += 1;
  else if (next === 5 && hundredths % 2 !== 0) hundredths += 1;
  const text = (hundredths / 100).toFixed(2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return negative ? `-${text}` : text;
}

/**
 * Semi-axis pair in the desktop string, for example "140km x 50km".
 * @param {number} semiMajorKm
 * @param {number} semiMinorKm
 * @returns {string}
 */
export function formatLandingAxes(semiMajorKm, semiMinorKm) {
  return `${formatLandingAxis(semiMajorKm)} x ${formatLandingAxis(semiMinorKm)}`;
}

function formatLandingAxis(km) {
  const meters = Number(km) * 1000;
  if (!Number.isFinite(meters)) return '';
  if (meters > 500) return `${formatLandingNumber(km)}km`;
  return `${formatLandingNumber(meters)}m`;
}
