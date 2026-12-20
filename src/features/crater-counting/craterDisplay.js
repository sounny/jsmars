/**
 * Desktop crater-counting display settings.
 *
 * JMARS CraterSettings uses an outline spinner of 1.0–5.0 in 0.5 steps
 * (default 2.0), a "Fill craters" checkbox, and a "Visible circle diameter
 * value" checkbox. CraterLView formats that diameter with DecimalFormat
 * "0.##": half-even rounding, at most two fraction digits, trailing zeros
 * omitted. Lengths above 500 m are shown in kilometres.
 */

export const CRATER_LINE_WEIGHTS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
export const DEFAULT_CRATER_LINE_WEIGHT = 2;

/**
 * Snap an outline width onto the desktop 1–5, half-pixel steps.
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeCraterLineWeight(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_CRATER_LINE_WEIGHT;
  const snapped = Math.round(n * 2) / 2;
  if (snapped < 1) return 1;
  if (snapped > 5) return 5;
  return snapped;
}

/**
 * Half-even round to two decimal places and drop trailing zeros.
 * @param {number} amount
 * @returns {string}
 */
function formatHalfEven(amount) {
  const negative = amount < 0;
  const fixed = Math.abs(amount).toFixed(8);
  const [whole, frac = ''] = fixed.split('.');
  const digits = `${frac}000`.slice(0, 3);
  let hundredths = (parseInt(whole, 10) * 100) + parseInt(digits.slice(0, 2), 10);
  const next = parseInt(digits[2], 10);
  const hasMore = /[1-9]/.test(frac.slice(3));
  if (next > 5 || (next === 5 && hasMore)) {
    hundredths += 1;
  } else if (next === 5 && hundredths % 2 !== 0) {
    hundredths += 1;
  }
  const text = (hundredths / 100).toFixed(2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return negative ? `-${text}` : text;
}

/**
 * Format a crater diameter the way the desktop cursor label does.
 * @param {number} meters
 * @returns {string} Empty when the value is not a usable length.
 */
export function formatCraterDiameter(meters) {
  const value = Number(meters);
  if (!Number.isFinite(value) || value < 0) return '';
  if (value > 500) {
    return `${formatHalfEven(value / 1000)} km`;
  }
  return `${formatHalfEven(value)} m`;
}

/**
 * Leaflet circle style for a stamped crater or the placement preview.
 * @param {{ weight?: number, fill?: boolean, ghost?: boolean }} [options]
 * @returns {{ color: string, weight: number, fillColor: string, fillOpacity: number }}
 */
export function craterCircleStyle({ weight, fill = true, ghost = false } = {}) {
  return {
    color: '#ffffff',
    weight: normalizeCraterLineWeight(weight),
    fillColor: ghost ? '#ffff00' : '#ff0000',
    fillOpacity: fill ? (ghost ? 0.1 : 0.2) : 0
  };
}
