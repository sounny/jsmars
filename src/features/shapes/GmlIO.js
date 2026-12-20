/**
 * JMARS GML shape file reader and writer.
 *
 * Matches jmars/edu/asu/jmars/util/GML.java: a non-namespaced
 * `<JMARS srsName="EPSG:4326">` document of gml:Point, gml:LineString,
 * and gml:Polygon / gml:LinearRing features. Coordinates are spatial-east
 * longitude, latitude. Java stores them in a float GeneralPath and prints
 * them with DecimalFormat("#.######"). Consecutive polygons share one
 * gml:Polygon wrapper, the same way GML.File.write does.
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
 * Round an exact decimal expansion to `digits` fraction places.
 * @param {'half-even' | 'half-up'} mode
 * @param {boolean} pad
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
 * Java DecimalFormat("#.######") of the float32 value, matching GeneralPath.
 * @param {number} value
 * @returns {string}
 */
export function formatGmlCoord(value) {
  if (!Number.isFinite(value)) throw new TypeError('Coordinate must be finite');
  const narrowed = Math.fround(value);
  const neg = narrowed < 0 || Object.is(narrowed, -0);
  const abs = Math.abs(narrowed);
  if (abs === 0) return neg ? '-0' : '0';
  const body = roundDecimal(abs, 6, 'half-even', false);
  if (body === '0') return neg ? '-0' : '0';
  return neg ? `-${body}` : body;
}

/**
 * GML.java javaStringToHtml. Escapes the four characters the desktop writer escapes.
 * @param {string} value
 * @returns {string}
 */
export function escapeGmlText(value) {
  return String(value).replace(/[&<>"]/g, (ch) => {
    if (ch === '&') return '&amp;';
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    return '&quot;';
  });
}

/**
 * @param {string} indent
 * @param {string} name
 * @param {string | null | undefined} id
 * @param {string | null | undefined} description
 * @returns {string}
 */
function openTag(indent, name, id, description) {
  let line = `${indent}<gml:${name} `;
  if (id != null) line += ` gml:id="${escapeGmlText(id)}" `;
  if (description != null) line += ` gml:description="${escapeGmlText(description)}" `;
  return `${line}>\n`;
}

/**
 * @param {Array<[number, number]>} positions
 * @param {boolean} closeRing Repeat the first vertex, as PathIterator.SEG_CLOSE does.
 * @returns {string}
 */
function writePositions(positions, closeRing) {
  const pts = (positions || []).map(([lon, lat]) => [Math.fround(lon), Math.fround(lat)]);
  if (closeRing && pts.length >= 1) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) pts.push([first[0], first[1]]);
  }
  return pts.map(([lon, lat]) => `\t\t\t<gml:pos>${formatGmlCoord(lon)},${formatGmlCoord(lat)}</gml:pos>\n`).join('');
}

/**
 * @param {Array<{ type: string, id?: string | null, description?: string | null, positions: Array<[number, number]> }>} features
 * @returns {string}
 */
export function formatJmarsGml(features) {
  let out = '<JMARS srsName="EPSG:4326">\n';
  let writingPolygons = false;
  for (const feature of features || []) {
    const type = feature?.type;
    const id = feature?.id;
    const description = feature?.description;
    if (type === 'point' || type === 'line') {
      if (writingPolygons) {
        out += '\t</gml:Polygon>\n';
        writingPolygons = false;
      }
      const tag = type === 'point' ? 'Point' : 'LineString';
      out += openTag('\t', tag, id, description);
      out += writePositions(feature.positions, false);
      out += `\t</gml:${tag}>\n`;
    } else if (type === 'polygon') {
      if (!writingPolygons) {
        out += '\t<gml:Polygon>\n';
        writingPolygons = true;
      }
      out += openTag('\t\t', 'LinearRing', id, description);
      out += writePositions(feature.positions, true);
      out += '\t\t</gml:LinearRing>\n';
    }
  }
  if (writingPolygons) out += '\t</gml:Polygon>\n';
  out += '</JMARS>\n';
  return out;
}

/**
 * Decode XML character references the way a non-namespace SAX parser does.
 * @param {string} value
 * @returns {string}
 */
function decodeXml(value) {
  return value.replace(/&(#x[0-9a-fA-F]+|#\d+|quot|amp|lt|gt|apos);/g, (all, ent) => {
    if (ent === 'quot') return '"';
    if (ent === 'amp') return '&';
    if (ent === 'lt') return '<';
    if (ent === 'gt') return '>';
    if (ent === 'apos') return "'";
    if (ent[1] === 'x') return String.fromCodePoint(parseInt(ent.slice(2), 16));
    return String.fromCodePoint(parseInt(ent.slice(1), 10));
  });
}

/**
 * @param {string} src
 * @param {string} name
 * @returns {string | null}
 */
function readAttr(src, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = src.match(new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*("([^"]*)"|'([^']*)')`));
  if (!match) return null;
  return decodeXml(match[2] != null ? match[2] : match[3]);
}

/**
 * @param {string} content
 * @returns {string[]}
 */
function coordTokens(content) {
  return content.trim().split(/[ \t,;\n]+/).filter(Boolean);
}

/**
 * @param {string} token
 * @returns {number}
 */
function floatCoord(token) {
  const value = Math.fround(Number(token));
  if (!Number.isFinite(value)) throw new Error('Invalid GML coordinate');
  return value;
}

const SHAPE_TAGS = new Set(['Point', 'LineString', 'Polygon', 'LinearRing']);

/**
 * Parse a JMARS GML document into point, line, and polygon features.
 * Longitude is first, latitude is second. Polygon rings include the repeated
 * closing vertex when the file has one.
 * @param {string} xmlText
 * @returns {Array<{ type: 'point' | 'line' | 'polygon', id: string | null, description: string | null, positions: Array<[number, number]> }>}
 */
export function parseJmarsGml(xmlText) {
  if (typeof xmlText !== 'string') throw new TypeError('GML must be text');
  const features = [];
  let shapeType = 0;
  let path = null;
  let pointCount = 0;
  let id = null;
  let description = null;
  let i = 0;

  const startElement = (local, attrSrc) => {
    if (local === 'Point') shapeType = 1;
    else if (local === 'LineString') shapeType = 2;
    else if (local === 'Polygon') shapeType = 3;
    else if (local === 'LinearRing' && shapeType !== 3) shapeType = 0;
    if (SHAPE_TAGS.has(local)) {
      id = readAttr(attrSrc, 'gml:id');
      description = readAttr(attrSrc, 'gml:description');
    }
  };

  const endElement = (local, content) => {
    if (local === 'posList' || local === 'coords' || local === 'coordinates') {
      const token = coordTokens(content);
      if (token.length < 2) throw new Error('Invalid GML coordinate');
      path = [];
      pointCount = 0;
      for (let t = 0; t + 1 < token.length; t += 2) {
        path.push([floatCoord(token[t]), floatCoord(token[t + 1])]);
        pointCount++;
      }
    } else if (local === 'pos') {
      const token = coordTokens(content);
      if (token.length < 2) throw new Error('Invalid GML coordinate');
      const point = [floatCoord(token[0]), floatCoord(token[1])];
      if (!path) {
        path = [point];
        pointCount = 1;
      } else {
        path.push(point);
        pointCount++;
      }
    } else if (local === 'Point') {
      if (shapeType === 1 && path && pointCount === 1) {
        features.push({ type: 'point', id, description, positions: path });
      }
      shapeType = 0;
      path = null;
      pointCount = 0;
    } else if (local === 'LineString') {
      if (shapeType === 2 && path && pointCount >= 2) {
        features.push({ type: 'line', id, description, positions: path });
      }
      shapeType = 0;
      path = null;
      pointCount = 0;
    } else if (local === 'LinearRing') {
      if (shapeType === 3 && path && pointCount >= 3) {
        features.push({ type: 'polygon', id, description, positions: path });
        path = null;
        pointCount = 0;
      }
    } else if (local === 'Polygon') {
      if (shapeType === 3) shapeType = 0;
    }
  };

  const length = xmlText.length;
  while (i < length) {
    const lt = xmlText.indexOf('<', i);
    if (lt < 0) break;
    if (xmlText.startsWith('<!--', lt)) {
      const end = xmlText.indexOf('-->', lt + 4);
      if (end < 0) throw new Error('Invalid GML');
      i = end + 3;
      continue;
    }
    if (xmlText.startsWith('<?', lt) || xmlText.startsWith('<!', lt)) {
      const end = xmlText.indexOf('>', lt + 2);
      if (end < 0) throw new Error('Invalid GML');
      i = end + 1;
      continue;
    }
    const gt = xmlText.indexOf('>', lt + 1);
    if (gt < 0) throw new Error('Invalid GML');
    let raw = xmlText.slice(lt + 1, gt).trim();
    const isEnd = raw.startsWith('/');
    if (isEnd) raw = raw.slice(1).trim();
    let selfClose = false;
    if (raw.endsWith('/')) {
      selfClose = true;
      raw = raw.slice(0, -1).trim();
    }
    const splitAt = raw.search(/\s/);
    const qName = splitAt === -1 ? raw : raw.slice(0, splitAt);
    const attrSrc = splitAt === -1 ? '' : raw.slice(splitAt);
    const local = qName.startsWith('gml:') ? qName.slice(4) : qName;
    const content = xmlText.slice(i, lt);
    if (isEnd) endElement(local, content);
    else startElement(local, attrSrc);
    i = gt + 1;
    if (!isEnd && selfClose) endElement(local, '');
  }

  return features;
}

/**
 * Build a GML feature from a GeoJSON geometry. Circles arrive as points.
 * Only the polygon exterior ring is written.
 * @param {{ type?: string, coordinates?: any }} geometry
 * @param {string | null | undefined} id
 * @param {string | null | undefined} description
 * @returns {{ type: string, id: string | null, description: string | null, positions: Array<[number, number]> } | null}
 */
export function featureFromGeometry(geometry, id, description) {
  if (!geometry) return null;
  const label = id == null ? null : String(id);
  const note = description == null ? null : String(description);
  if (geometry.type === 'Point') {
    const [lon, lat] = geometry.coordinates || [];
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
    return { type: 'point', id: label, description: note, positions: [[lon, lat]] };
  }
  if (geometry.type === 'LineString') {
    const positions = (geometry.coordinates || [])
      .filter((pair) => Number.isFinite(pair?.[0]) && Number.isFinite(pair?.[1]))
      .map((pair) => [pair[0], pair[1]]);
    if (positions.length < 2) return null;
    return { type: 'line', id: label, description: note, positions };
  }
  if (geometry.type === 'Polygon') {
    const ring = geometry.coordinates?.[0] || [];
    const positions = ring
      .filter((pair) => Number.isFinite(pair?.[0]) && Number.isFinite(pair?.[1]))
      .map((pair) => [pair[0], pair[1]]);
    if (positions.length < 3) return null;
    return { type: 'polygon', id: label, description: note, positions };
  }
  return null;
}
