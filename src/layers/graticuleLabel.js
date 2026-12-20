/**
 * Desktop grid labels.
 * Numbers follow a plain DecimalFormat (`#,##0.###`): whole degrees have no
 * fraction. Longitude is positive-east 0 to 360 with an E suffix.
 * Latitude uses N and S. The equator is 0°.
 */

export function formatGraticuleNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const rounded = Math.round((n + Number.EPSILON) * 1000) / 1000;
  if (Object.is(rounded, -0) || Math.abs(rounded) < 5e-4) return '0';
  if (Math.abs(rounded - Math.round(rounded)) < 5e-4) return String(Math.round(rounded));
  return String(rounded);
}

/**
 * @param {number} latDeg
 * @returns {string}
 */
export function formatGraticuleLatitude(latDeg) {
  const lat = Number(latDeg);
  if (!Number.isFinite(lat)) return '';
  const abs = formatGraticuleNumber(Math.abs(lat));
  if (lat > 0) return `${abs}\u00b0N`;
  if (lat < 0) return `${abs}\u00b0S`;
  return `${abs}\u00b0`;
}

/**
 * East-positive longitude, labeled as east 0–360.
 * @param {number} eastLng
 * @returns {string}
 */
export function formatGraticuleLongitude(eastLng) {
  const lng = Number(eastLng);
  if (!Number.isFinite(lng)) return '';
  const east = ((lng % 360) + 360) % 360;
  return `${formatGraticuleNumber(east)}\u00b0E`;
}
