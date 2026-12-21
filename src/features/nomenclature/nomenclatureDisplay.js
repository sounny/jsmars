/**
 * Desktop nomenclature display settings from NomenclatureSettings.
 *
 * Points default to red and labels to white. Both are shown. Hover tips
 * use the desktop string: the name, the type when it is not already in the
 * name, then coordinates and diameter, then the origin. Numbers use
 * DecimalFormat "0.###" (half-even, at most three fraction digits).
 */

export const DEFAULT_NOMENCLATURE_POINT_COLOR = '#ff0000';
export const DEFAULT_NOMENCLATURE_LABEL_COLOR = '#ffffff';

/**
 * Accept a #rrggbb color. Anything else keeps the fallback.
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
export function normalizeNomenclatureColor(value, fallback) {
  const text = String(value || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(text) ? text.toLowerCase() : fallback;
}

/**
 * Half-even round to three decimal places and drop trailing zeros.
 * @param {number} amount
 * @returns {string}
 */
export function formatNomenclatureNumber(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(8);
  const [whole, frac = ''] = fixed.split('.');
  const digits = `${frac}0000`.slice(0, 4);
  let thousandths = (parseInt(whole, 10) * 1000) + parseInt(digits.slice(0, 3), 10);
  const next = parseInt(digits[3], 10);
  const hasMore = /[1-9]/.test(frac.slice(4));
  if (next > 5 || (next === 5 && hasMore)) {
    thousandths += 1;
  } else if (next === 5 && thousandths % 2 !== 0) {
    thousandths += 1;
  }
  const text = (thousandths / 1000).toFixed(3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return negative ? `-${text}` : text;
}

/**
 * Desktop hover tip for one named feature.
 * @param {{ name?: string, type?: string, lat?: number, lon?: number, diameterKm?: number, diameter?: number, origin?: string }} feature
 * @returns {string}
 */
export function formatNomenclatureTip(feature = {}) {
  const name = feature.name || '';
  const type = feature.type || '';
  let info = name;
  if (type && !name.includes(type)) info += ` ${type}`;

  const lat = formatNomenclatureNumber(feature.lat);
  const lon = formatNomenclatureNumber(feature.lon);
  const diameter = Number(feature.diameterKm != null ? feature.diameterKm : feature.diameter);
  info += `  (${lat}°, ${lon}°`;
  if (Number.isFinite(diameter) && diameter > 0) {
    info += `,  ${formatNomenclatureNumber(diameter)} km) `;
  } else {
    info += ')';
  }
  if (feature.origin) info += feature.origin;
  return info;
}
