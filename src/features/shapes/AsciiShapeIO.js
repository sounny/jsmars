/**
 * JMARS ASCII polygon files.
 *
 * Matches jmars/edu/asu/jmars/layer/util/features/FeatureProviderASCII.java.
 * One closed polygon per line, spatial-east longitude then latitude, separated
 * by commas. Points and lines are not written. Coordinates use the US
 * NumberFormat with at most three fraction digits (half-even, grouping on).
 */

/**
 * @param {number} abs A non-negative finite number.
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
 * @param {number} digits
 * @param {'half-even' | 'half-up'} mode
 * @param {boolean} pad
 * @returns {string}
 */
function roundDecimal(abs, digits, mode, pad) {
  const { intDigits, fracDigits, more } = exactDecimal(abs);
  const frac = fracDigits.padEnd(digits + 1, '0');
  const keep = frac.slice(0, digits);
  const next = frac[digits] || '0';
  const rest = frac.slice(digits + 1);
  let roundUp = false;
  if (next > '5') roundUp = true;
  else if (next < '5') roundUp = false;
  else if (more || /[1-9]/.test(rest)) roundUp = true;
  else if (mode === 'half-up') roundUp = true;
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

  if (!pad) fracOut = fracOut.replace(/0+$/, '');
  return fracOut ? `${intOut}.${fracOut}` : intOut;
}

/**
 * @param {string} body A non-negative plain decimal.
 * @returns {string}
 */
function addGrouping(body) {
  const [intPart, frac] = body.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac ? `${grouped}.${frac}` : grouped;
}

/**
 * Java NumberFormat.getNumberInstance() with maximumFractionDigits = 3.
 * Locale is US, rounding is half-even, and grouping commas are enabled.
 * @param {number} value
 * @returns {string}
 */
export function formatAsciiCoord(value) {
  if (!Number.isFinite(value)) throw new TypeError('Coordinate must be finite');
  const neg = value < 0 || Object.is(value, -0);
  const abs = Math.abs(value);
  if (abs === 0) return neg ? '-0' : '0';
  const body = roundDecimal(abs, 3, 'half-even', false);
  if (body === '0') return neg ? '-0' : '0';
  return neg ? `-${addGrouping(body)}` : addGrouping(body);
}

/**
 * Drop a repeated closing vertex. The desktop writer emits path vertices
 * and lets the closed-path flag close the ring.
 * @param {Array<[number, number]>} positions
 * @returns {Array<[number, number]>}
 */
function openRing(positions) {
  const pts = (positions || []).filter((pair) => Number.isFinite(pair?.[0]) && Number.isFinite(pair?.[1]));
  if (pts.length >= 2) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) pts.pop();
  }
  return pts;
}

/**
 * @param {Array<{ type?: string, positions: Array<[number, number]> }>} features
 * @returns {{ text: string, saved: number, ignored: number }}
 */
export function formatAsciiPolygons(features) {
  const lines = [];
  let ignored = 0;
  for (const feature of features || []) {
    if (feature?.type !== 'polygon') {
      ignored++;
      continue;
    }
    const ring = openRing(feature.positions);
    if (ring.length < 3) {
      ignored++;
      continue;
    }
    lines.push(ring.map(([lon, lat]) => `${formatAsciiCoord(lon)},${formatAsciiCoord(lat)}`).join(','));
  }
  return {
    text: lines.length ? `${lines.join('\n')}\n` : '',
    saved: lines.length,
    ignored
  };
}

/**
 * Split a line the way StringTokenizer does for the delimiter set " \t,;".
 * @param {string} line
 * @returns {string[]}
 */
function tokens(line) {
  return line.split(/[ \t,;]+/).filter(Boolean);
}

/**
 * Read polygons from a JMARS ASCII file. Coordinates are float32, longitude first.
 * A line needs at least three vertices. Blank lines are skipped.
 * @param {string} text
 * @returns {Array<{ type: 'polygon', positions: Array<[number, number]> }>}
 */
export function parseAsciiPolygons(text) {
  if (typeof text !== 'string') throw new TypeError('ASCII shape file must be text');
  const features = [];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (line.length === 0) continue;
    const parts = tokens(line);
    if (!parts.length) continue;
    const positions = [];
    const count = Math.floor(parts.length / 2);
    if (count < 3) continue;
    for (let i = 0; i < count; i++) {
      const lon = Math.fround(Number(parts[i * 2]));
      const lat = Math.fround(Number(parts[i * 2 + 1]));
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
        throw new Error('ASCII polygon line has a non-numeric coordinate');
      }
      positions.push([lon, lat]);
    }
    features.push({ type: 'polygon', positions });
  }
  return features;
}

/**
 * True when a .txt file is the JMARS polygon list rather than WKT.
 * WKT starts with a geometry keyword. ASCII lines are numbers and separators.
 * @param {string} text
 * @returns {boolean}
 */
export function looksLikeAsciiPolygons(text) {
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return false;
  return lines.every((line) => /^[-+0-9.eE \t,;]+$/.test(line) && /[0-9]/.test(line));
}

/**
 * @param {{ type?: string, coordinates?: any }} geometry
 * @returns {{ type: 'polygon', positions: Array<[number, number]> } | null}
 */
export function polygonFromGeometry(geometry) {
  if (!geometry || geometry.type !== 'Polygon') return null;
  const ring = geometry.coordinates?.[0] || [];
  const positions = ring
    .filter((pair) => Number.isFinite(pair?.[0]) && Number.isFinite(pair?.[1]))
    .map((pair) => [pair[0], pair[1]]);
  if (positions.length < 3) return null;
  return { type: 'polygon', positions };
}
