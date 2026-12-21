/**
 * Desktop JMARS CSV shape files.
 *
 * Matches the point and geometry columns of
 * jmars/edu/asu/jmars/layer/util/features/FeatureProviderCSV.java.
 * An all-point file uses longitude, latitude. Any line or polygon switches
 * the file to a geometry column of WKT. Attribute columns keep the
 * name:type suffix. Point longitude and latitude columns use
 * DecimalFormat("#.#####"). Geometry-column WKT keeps coordinate precision,
 * matching desktop WKTWriter(2), which writes two ordinates rather than
 * rounding to five decimals.
 */

const LON_ALIASES = ['lon', 'long', 'longitude (deg e)', 'longitude (e)', 'longitude'];
const LAT_ALIASES = ['lat', 'latitude (deg n)', 'latitude (n)', 'latitude'];
const GEOM_ALIASES = ['wkt', 'geometry'];
const POLAR_LABELS = ['polar_radius', 'c_axis_radius'];
const EQUAT_LABELS = ['equat_radius', 'a_axis_radius', 'b_axis_radius'];
const LON_DIR_LABELS = ['lon_dir', 'longitude_direction', 'positive_longitude_direction'];

/**
 * @param {number} abs
 * @returns {{ intDigits: string, fracDigits: string, more: boolean }}
 */
function exactDecimal(abs) {
  const buf = new ArrayBuffer(8);
  new Float64Array(buf)[0] = abs;
  const bits = new BigUint64Array(buf)[0];
  const exp = Number((bits >> 52n) & 0x7ffn);
  const frac = bits & ((1n << 52n) - 1n);
  let mant;
  let e;
  if (exp === 0) {
    if (frac === 0n) return { intDigits: '0', fracDigits: '', more: false };
    mant = frac;
    e = -1074;
  } else if (exp === 0x7ff) {
    throw new TypeError('Non-finite number');
  } else {
    mant = (1n << 52n) | frac;
    e = exp - 1023 - 52;
  }
  let num = mant;
  let den = 1n;
  if (e >= 0) num <<= BigInt(e);
  else den <<= BigInt(-e);
  const intPart = num / den;
  let rem = num % den;
  let fracDigits = '';
  for (let i = 0; i < 40 && rem !== 0n; i++) {
    rem *= 10n;
    fracDigits += String(rem / den);
    rem %= den;
  }
  return { intDigits: intPart.toString(), fracDigits, more: rem !== 0n };
}

/**
 * @param {number} abs
 * @returns {string}
 */
function roundHalfEven(abs) {
  const digits = 5;
  const { intDigits, fracDigits, more } = exactDecimal(abs);
  const frac = fracDigits.padEnd(digits + 1, '0');
  const keep = frac.slice(0, digits);
  const next = frac[digits] || '0';
  const rest = frac.slice(digits + 1);
  let roundUp = false;
  if (next > '5') roundUp = true;
  else if (next < '5') roundUp = false;
  else if (more || /[1-9]/.test(rest)) roundUp = true;
  else {
    const lastDigit = keep.length ? keep[keep.length - 1] : intDigits[intDigits.length - 1];
    roundUp = (Number(lastDigit) % 2) === 1;
  }
  let intOut = intDigits;
  let fracOut = keep;
  if (roundUp) {
    const digitsAll = (intDigits + keep).split('').map(Number);
    let carry = 1;
    for (let i = digitsAll.length - 1; i >= 0 && carry; i--) {
      const sum = digitsAll[i] + carry;
      digitsAll[i] = sum % 10;
      carry = Math.floor(sum / 10);
    }
    if (carry) digitsAll.unshift(carry);
    const joined = digitsAll.join('');
    const splitAt = joined.length - digits;
    intOut = joined.slice(0, splitAt) || '0';
    fracOut = joined.slice(splitAt);
  }
  fracOut = fracOut.replace(/0+$/, '');
  return fracOut ? `${intOut}.${fracOut}` : intOut;
}

/**
 * Java DecimalFormat("#.#####"). ±5e-6 prints as 0 and -0.
 * @param {number} value
 * @returns {string}
 */
export function formatJmarsCsvCoord(value) {
  if (!Number.isFinite(value)) throw new TypeError('Coordinate must be finite');
  if (value === 5e-6) return '0';
  if (value === -5e-6) return '-0';
  const neg = value < 0 || Object.is(value, -0);
  const abs = Math.abs(value);
  if (abs === 0) return neg ? '-0' : '0';
  const body = roundHalfEven(abs);
  if (body === '0') return neg ? '-0' : '0';
  return neg ? `-${body}` : body;
}

/**
 * @param {string} value
 * @returns {string}
 */
function quoteCsv(value) {
  const text = value == null ? '' : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/**
 * @param {string[]} cells
 * @returns {string}
 */
function writeRecord(cells) {
  return `${cells.map(quoteCsv).join(',')}\n`;
}

/**
 * Geometry-column ordinate. Desktop WKTWriter keeps the coordinate precision.
 * @param {number} value
 * @returns {string}
 */
export function formatJmarsWktCoord(value) {
  if (!Number.isFinite(value)) throw new TypeError('Coordinate must be finite');
  if (Object.is(value, -0)) return '-0';
  const text = String(value);
  if (!/[eE]/.test(text)) return text;
  return value.toFixed(16).replace(/\.?0+$/, '');
}

/**
 * @param {Array<[number, number]>} positions
 * @param {boolean} close
 * @returns {string}
 */
function wktPositions(positions, close) {
  const pts = positions.map(([lon, lat]) => [lon, lat]);
  if (close && pts.length) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) pts.push(first);
  }
  return pts.map(([lon, lat]) => `${formatJmarsWktCoord(lon)} ${formatJmarsWktCoord(lat)}`).join(', ');
}

/**
 * @param {Array<Array<[number, number]>>} rings
 * @returns {string}
 */
function wktPolygon(rings) {
  const closed = (rings || []).map((ring) => `(${wktPositions(ring, true)})`);
  return `POLYGON (${closed.join(', ')})`;
}

/**
 * @param {{ type: string, positions: Array<[number, number]>, rings?: Array<Array<[number, number]>> }} feature
 * @returns {string}
 */
function featureWkt(feature) {
  if (feature.type === 'point') {
    const [lon, lat] = feature.positions[0];
    return `POINT (${formatJmarsWktCoord(lon)} ${formatJmarsWktCoord(lat)})`;
  }
  if (feature.type === 'line') return `LINESTRING (${wktPositions(feature.positions, false)})`;
  return wktPolygon(feature.rings && feature.rings.length ? feature.rings : [feature.positions]);
}

/**
 * @param {Array<{ type: string, name?: string | null, attributes?: Record<string, string>, positions: Array<[number, number]> }>} features
 * @returns {string}
 */
export function formatJmarsCsv(features) {
  const list = features || [];
  const allPoints = list.every((feature) => feature.type === 'point');
  const extraKeys = [];
  list.forEach((feature) => {
    Object.keys(feature.attributes || {}).forEach((key) => {
      if (key === 'name' || key === 'Label') return;
      if (!extraKeys.includes(key)) extraKeys.push(key);
    });
  });
  extraKeys.sort();
  const headers = allPoints
    ? ['longitude', 'latitude', 'Label:string', ...extraKeys.map((key) => `${key}:string`)]
    : ['geometry', 'Label:string', ...extraKeys.map((key) => `${key}:string`)];
  let text = writeRecord(headers);
  list.forEach((feature) => {
    const label = feature.name == null ? (feature.attributes?.name || feature.attributes?.Label || '') : feature.name;
    const extras = extraKeys.map((key) => feature.attributes?.[key] ?? '');
    if (allPoints) {
      const [lon, lat] = feature.positions[0];
      text += writeRecord([formatJmarsCsvCoord(lon), formatJmarsCsvCoord(lat), label, ...extras]);
    } else {
      text += writeRecord([featureWkt(feature), label, ...extras]);
    }
  });
  return text;
}

/**
 * @param {string} text
 * @param {string} delim
 * @returns {string[][]}
 */
function parseRecords(text, delim) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const source = text.endsWith('\n') ? text : `${text}\n`;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      if (source[i - 1] === '\r') cell = cell.slice(0, -1);
      row.push(cell);
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  return rows;
}

/**
 * @param {string} name
 * @returns {{ name: string, typed: boolean }}
 */
function splitHeader(name) {
  const bits = String(name).split(':');
  if (bits.length === 2) return { name: bits[0], typed: true };
  return { name: String(name), typed: false };
}

/**
 * @param {string[]} headers
 * @param {string[]} aliases
 * @returns {number}
 */
function bestAlias(headers, aliases) {
  let found = -1;
  let rank = -1;
  headers.forEach((header, index) => {
    const name = splitHeader(header).name.trim().toLowerCase();
    const next = aliases.indexOf(name);
    if (next > rank) {
      rank = next;
      found = index;
    }
  });
  return found;
}

/**
 * @param {string} line
 * @param {string[]} aliases
 * @returns {string | null}
 */
function labelValue(line, aliases) {
  const lower = line.trim().toLowerCase().replace(/^[ \t#]+/, '');
  for (const alias of aliases) {
    const at = lower.indexOf(alias);
    if (at < 0) continue;
    const rest = lower.slice(at + alias.length);
    const match = rest.match(/^[ \t=]+(.+)$/);
    if (match) return match[1].trim();
  }
  return null;
}

/**
 * @param {string} text
 * @returns {{ west: boolean, scalar: number, body: string }}
 */
function readPreamble(text) {
  const lines = text.split(/\r?\n/);
  let west = false;
  let polar = 1;
  let equat = 1;
  let start = 0;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) {
      start = i + 1;
      continue;
    }
    const dir = labelValue(raw, LON_DIR_LABELS);
    const polarValue = labelValue(raw, POLAR_LABELS);
    const equatValue = labelValue(raw, EQUAT_LABELS);
    if (dir != null) {
      const value = dir.toLowerCase();
      if (value === 'w' || value === 'west') west = true;
      else if (value === 'e' || value === 'east') west = false;
      start = i + 1;
      continue;
    }
    if (polarValue != null) {
      const number = Number(polarValue);
      if (Number.isFinite(number)) polar = number;
      start = i + 1;
      continue;
    }
    if (equatValue != null) {
      const number = Number(equatValue);
      if (Number.isFinite(number)) {
        if (equat !== 1 && equat !== number) throw new Error('Two equatorial radii must be equal');
        equat = number;
      }
      start = i + 1;
      continue;
    }
    if (raw.startsWith('#')) {
      start = i + 1;
      continue;
    }
    break;
  }
  const scalar = polar === equat ? 1 : (polar / equat) ** 2;
  return { west, scalar, body: lines.slice(start).join('\n') };
}

/**
 * @param {string} cell
 * @param {boolean} west
 * @returns {number}
 */
function parseLon(cell, west) {
  const lower = cell.trim().toLowerCase();
  const match = lower.match(/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
  if (!match) throw new Error('Invalid longitude');
  let value = Math.fround(Number(match[0]));
  const suffix = lower.slice(match[0].length);
  let negative = west;
  if (negative && suffix.includes('e')) negative = false;
  else if (!negative && suffix.includes('w')) negative = true;
  if (negative) value = Math.fround(-value);
  return value;
}

/**
 * @param {string} cell
 * @param {number} scalar
 * @returns {number}
 */
function parseLat(cell, scalar) {
  const lower = cell.trim().toLowerCase();
  const match = lower.match(/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
  if (!match) throw new Error('Invalid latitude');
  let value = Math.fround(Number(match[0]));
  const suffix = lower.slice(match[0].length);
  if (suffix.includes('s')) value = Math.fround(-Math.abs(value));
  else if (suffix.includes('n')) value = Math.fround(Math.abs(value));
  if (scalar !== 1) {
    const rad = value * Math.PI / 180;
    value = Math.fround(Math.atan(Math.tan(rad) * scalar) * 180 / Math.PI);
  }
  return value;
}

/**
 * @param {string} text
 * @returns {boolean}
 */
export function looksLikeJmarsCsv(text) {
  try {
    const { body } = readPreamble(text);
    const firstLine = body.split(/\r?\n/).find((line) => line.trim());
    if (!firstLine) return false;
    const delim = firstLine.includes('\t') ? '\t' : firstLine.includes('|') && !firstLine.includes(',') ? '|' : ',';
    const header = parseRecords(`${firstLine}\n`, delim)[0] || [];
    const names = header.map((cell) => splitHeader(cell).name.trim().toLowerCase());
    if (names.some((name) => GEOM_ALIASES.includes(name))) return true;
    if (header.some((cell) => splitHeader(cell).typed)) return true;
    if (names.includes('id') && names.includes('type')) return false;
    return bestAlias(header, LON_ALIASES) >= 0 && bestAlias(header, LAT_ALIASES) >= 0;
  } catch {
    return false;
  }
}

/**
 * @param {Array<[number, number]>} ring
 * @returns {Array<[number, number]>}
 */
function copyRing(ring) {
  return (ring || []).map((pair) => [pair[0], pair[1]]);
}

/**
 * Expand one WKT geometry into point, line, and polygon features.
 * Polygon holes stay on the feature. Multipart geometries become one feature per part.
 * @param {{ type: string, coordinates: any }} geometry
 * @returns {Array<{ type: 'point' | 'line' | 'polygon', positions: Array<[number, number]>, rings?: Array<Array<[number, number]>> }>}
 */
function geometryFeatures(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Point') {
    const [lon, lat] = geometry.coordinates;
    return [{ type: 'point', positions: [[lon, lat]] }];
  }
  if (geometry.type === 'MultiPoint') {
    return (geometry.coordinates || []).map((pair) => ({ type: 'point', positions: [[pair[0], pair[1]]] }));
  }
  if (geometry.type === 'LineString') {
    return [{ type: 'line', positions: copyRing(geometry.coordinates) }];
  }
  if (geometry.type === 'MultiLineString') {
    return (geometry.coordinates || []).map((line) => ({ type: 'line', positions: copyRing(line) }));
  }
  if (geometry.type === 'Polygon') {
    const rings = (geometry.coordinates || []).map(copyRing);
    return [{ type: 'polygon', positions: rings[0] || [], rings }];
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates || []).map((polygon) => {
      const rings = (polygon || []).map(copyRing);
      return { type: 'polygon', positions: rings[0] || [], rings };
    });
  }
  return [];
}

/**
 * Read a desktop JMARS CSV shape file.
 * @param {string} text
 * @param {(wkt: string) => { type: string, coordinates: any } | null} parseWkt
 * @returns {Array<{ type: 'point' | 'line' | 'polygon', name: string, attributes: Record<string, string>, positions: Array<[number, number]> }>}
 */
export function parseJmarsCsv(text, parseWkt) {
  if (typeof text !== 'string') throw new TypeError('CSV must be text');
  const { west, scalar, body } = readPreamble(text);
  const sample = body.split(/\r?\n/).find((line) => line.trim()) || '';
  let delim = ',';
  if (sample.includes('\t')) delim = '\t';
  else if (sample.includes('|') && !sample.includes(',')) delim = '|';
  const rows = parseRecords(body, delim);
  if (!rows.length) return [];
  const header = rows[0];
  let geomCol = bestAlias(header, GEOM_ALIASES);
  let lonCol = bestAlias(header, LON_ALIASES);
  let latCol = bestAlias(header, LAT_ALIASES);
  if (geomCol < 0 && (lonCol < 0 || latCol < 0)) {
    throw new Error('Could not find geometry columns');
  }
  if (geomCol >= 0) {
    lonCol = -1;
    latCol = -1;
  }
  const columns = header.map((cell, index) => {
    if (index === geomCol || index === lonCol || index === latCol) return null;
    const split = splitHeader(cell);
    return split.name.trim();
  });
  const features = [];
  for (const row of rows.slice(1)) {
    const attributes = {};
    let name = '';
    columns.forEach((column, index) => {
      if (!column) return;
      const value = row[index] == null ? '' : row[index];
      if (!value) return;
      if (column.toLowerCase() === 'label' || column.toLowerCase() === 'name') name = value;
      else attributes[column] = value;
    });
    let parts = [];
    if (geomCol >= 0) {
      const geometry = parseWkt ? parseWkt(row[geomCol] || '') : null;
      parts = geometryFeatures(geometry);
      if (!parts.length) throw new Error('Invalid WKT geometry');
    } else {
      parts = [{
        type: 'point',
        positions: [[parseLon(row[lonCol] || '', west), parseLat(row[latCol] || '', scalar)]]
      }];
    }
    parts.forEach((feature) => features.push({ ...feature, name, attributes }));
  }
  return features;
}
