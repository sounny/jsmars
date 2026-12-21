/**
 * Desktop projection sidecar from GeoreferenceFileExport.saveProjFile.
 * The body is a sphere of mean radius, in meters, with inverse flattening 0.
 */

import { BODIES } from '../../util/geo.js';

const DEGREE_UNIT = '0.0174532925199433';

function formatJavaDouble(value) {
  const rounded = Math.round(value * 1e6) / 1e6;
  if (Number.isInteger(rounded)) return rounded.toFixed(1);
  return String(rounded);
}

/**
 * WKT GEOGCS for the active body, matching the desktop export string.
 * @param {string} [bodyKey]
 * @returns {string}
 */
export function geographicPrjWkt(bodyKey) {
  const key = String(bodyKey || 'mars').toLowerCase();
  const body = BODIES[key] || BODIES.mars;
  const name = body.name;
  const radiusM = formatJavaDouble(body.meanRadius * 1000);
  return `GEOGCS["GCS_${name}",DATUM["D_${name}",SPHEROID["S_${name}",${radiusM},0.0]],PRIMEM["Reference_Meridian",0.0],UNIT["degree",${DEGREE_UNIT}]]`;
}
