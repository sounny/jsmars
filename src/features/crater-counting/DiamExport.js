/**
 * Craterstats .diam writers.
 *
 * Matches the desktop JMARS exporters:
 * - jmars/edu/asu/jmars/layer/crater/FeatureProviderDIAM.java (old format)
 * - jmars/edu/asu/jmars/layer/crater/FeatureProviderDIAM2014.java (2014 format)
 *
 * Diameters are stored in meters, as in Crater.DIAMETER, and written in
 * kilometers with Java's Double.toString. The 2014 longitude and latitude
 * use DecimalFormat("#.#####") (US digits, half-even, trailing zeros
 * dropped). The study area uses String.format("%.3f").
 */

const AREA_RE = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;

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
 * Round an exact decimal expansion to `digits` fraction places.
 * @param {'half-even' | 'half-up'} mode
 * @param {boolean} pad Keep trailing zeros out to `digits`.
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
 * Java DecimalFormat("#.#####") for a finite number.
 * ±5e-6 is the one value where OpenJDK's formatter does not follow
 * BigDecimal half-even; it prints 0 and -0.
 * @param {number} value
 * @returns {string}
 */
export function formatCraterstatsCoord(value) {
  if (!Number.isFinite(value)) throw new TypeError('Coordinate must be finite');
  if (value === 5e-6) return '0';
  if (value === -5e-6) return '-0';
  const neg = value < 0 || Object.is(value, -0);
  const abs = Math.abs(value);
  if (abs === 0) return neg ? '-0' : '0';
  const body = roundDecimal(abs, 5, 'half-even', false);
  if (body === '0') return neg ? '-0' : '0';
  return neg ? `-${body}` : body;
}

/**
 * Java Double.toString for a finite number.
 * @param {number} value
 * @returns {string}
 */
export function javaDoubleToString(value) {
  if (Number.isNaN(value)) return 'NaN';
  if (value === Infinity) return 'Infinity';
  if (value === -Infinity) return '-Infinity';
  if (value === 0) return Object.is(value, -0) ? '-0.0' : '0.0';
  const neg = value < 0;
  const abs = Math.abs(value);
  let body;
  if (abs >= 1e-3 && abs < 1e7) {
    body = abs.toString();
    if (/e/i.test(body)) body = plainFromScientific(body);
    if (!body.includes('.')) body += '.0';
  } else {
    body = toJavaScientific(abs);
  }
  return neg ? `-${body}` : body;
}

function toJavaScientific(abs) {
  const expStr = abs.toExponential();
  const match = expStr.match(/^(\d+(?:\.\d+)?)e([+-]?\d+)$/i);
  if (!match) return expStr.replace('e', 'E');
  let coeff = match[1];
  if (!coeff.includes('.')) coeff += '.0';
  return `${coeff}E${Number(match[2])}`;
}

function plainFromScientific(scientific) {
  const match = scientific.match(/^(\d+(?:\.\d+)?)e([+-]?\d+)$/i);
  if (!match) return scientific;
  const digits = match[1].replace('.', '');
  const exp = Number(match[2]);
  const dot = match[1].indexOf('.');
  const shift = exp + (dot === -1 ? digits.length : dot);
  if (shift <= 0) return `0.${'0'.repeat(-shift)}${digits}`;
  if (shift >= digits.length) return `${digits}${'0'.repeat(shift - digits.length)}`;
  return `${digits.slice(0, shift)}.${digits.slice(shift)}`;
}

/**
 * Shortest round-trip decimal, without a trailing ".0".
 * This is the digit string Java's Formatter uses for %f, not the exact binary expansion.
 * @param {number} abs
 * @returns {string}
 */
function shortestPlain(abs) {
  if (abs === 0) return '0';
  let body = (abs >= 1e-3 && abs < 1e7) ? abs.toString() : toJavaScientific(abs);
  if (/e/i.test(body)) body = plainFromScientific(body.replace(/\.0(?=E)/, ''));
  if (body.endsWith('.0')) body = body.slice(0, -2);
  return body;
}

/**
 * Half-up round a plain decimal string and keep exactly `digits` fraction digits.
 * @param {string} plain
 * @param {number} digits
 * @returns {string}
 */
function halfUpPlain(plain, digits) {
  const negative = plain.startsWith('-');
  const unsigned = negative ? plain.slice(1) : plain;
  const [intRaw, fracRaw = ''] = unsigned.split('.');
  const frac = fracRaw.padEnd(digits + 1, '0');
  const keep = frac.slice(0, digits);
  const roundUp = frac[digits] >= '5';
  let digitsAll = (intRaw + keep).split('').map(Number);
  if (roundUp) {
    let carry = 1;
    for (let i = digitsAll.length - 1; i >= 0 && carry; i--) {
      const sum = digitsAll[i] + carry;
      digitsAll[i] = sum % 10;
      carry = Math.floor(sum / 10);
    }
    if (carry) digitsAll.unshift(carry);
  }
  const joined = digitsAll.join('');
  const splitAt = joined.length - digits;
  const intOut = joined.slice(0, splitAt) || '0';
  const fracOut = joined.slice(splitAt);
  return `${intOut}.${fracOut}`;
}

/**
 * Java String.format(Locale.US, "%.3f", area).
 * @param {number} areaKm2
 * @returns {string}
 */
export function formatStudyArea(areaKm2) {
  if (!Number.isFinite(areaKm2)) {
    throw new TypeError('Study area must be a finite number of square kilometers');
  }
  const neg = areaKm2 < 0 || Object.is(areaKm2, -0);
  const body = halfUpPlain(shortestPlain(Math.abs(areaKm2)), 3);
  if (body === '0.000') return neg ? '-0.000' : '0.000';
  return neg ? `-${body}` : body;
}

/**
 * Parse the study-area field the way Double.parseDouble does: the whole
 * string must be a number. Commas are rejected.
 * @param {string} text
 * @returns {number}
 */
export function parseStudyArea(text) {
  const raw = String(text ?? '').trim();
  if (!AREA_RE.test(raw)) {
    throw new TypeError('Study area must be a number of square kilometers');
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new TypeError('Study area must be a finite number of square kilometers');
  }
  return value;
}

function headerTitle(title) {
  return String(title ?? '').replace(/[\r\n]+/g, ' ');
}

function craterRows(craters) {
  if (!Array.isArray(craters)) throw new TypeError('Craters must be a list');
  return craters.map((crater, index) => {
    const diameterM = crater?.diameter;
    const lat = crater?.lat;
    const lon = crater?.lng;
    if (!Number.isFinite(diameterM) || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new TypeError(`Crater ${index + 1} needs a finite diameter, latitude, and longitude`);
    }
    return {
      diamKm: javaDoubleToString(diameterM / 1000),
      lat: formatCraterstatsCoord(lat),
      lon: formatCraterstatsCoord(lon)
    };
  });
}

/**
 * Old Craterstats .diam file. One diameter, in km, per line.
 * @param {{ title?: string, areaKm2: number, craters: Array<{diameter: number, lat: number, lng: number}> }} input
 * @returns {string}
 */
export function formatDiamOld(input) {
  const rows = craterRows(input.craters);
  const lines = [
    `#${headerTitle(input.title)}`,
    '#',
    `Area <km^2> = ${formatStudyArea(input.areaKm2)}`,
    '#diameter, km',
    ...rows.map(row => row.diamKm)
  ];
  return `${lines.join('\n')}\n`;
}

/**
 * Craterstats 2014 .diam file. Each row is "diameter lon lat".
 * @param {{ title?: string, areaKm2: number, craters: Array<{diameter: number, lat: number, lng: number}> }} input
 * @returns {string}
 */
export function formatDiam2014(input) {
  const rows = craterRows(input.craters);
  const lines = [
    `#${headerTitle(input.title)}`,
    '# area, km^2',
    `area = ${formatStudyArea(input.areaKm2)}`,
    '# crater = {diameter, lon, lat',
    'crater = {diameter, lon, lat',
    ...rows.map(row => `${row.diamKm} ${row.lon} ${row.lat}`),
    '}'
  ];
  return `${lines.join('\n')}\n`;
}
