/**
 * Desktop custom-map defaults from Layer.alpha and FileUploadDialog.
 * A new layer opens fully opaque. An ignore value, or a per-band list,
 * is drawn transparent. Blank means every pixel stays visible.
 */

export const DEFAULT_LAYER_ALPHA = 1;

/**
 * Parse the desktop ignore field.
 * Examples: "0", "255,255,0", "0,-,-". Blank or invalid text means no ignore rule.
 * @param {string} text
 * @returns {{mode:'all', value:number}|{mode:'bands', bands:Array<number|null>}|null}
 */
export function parseIgnoreSpec(text) {
  const raw = String(text ?? '').trim();
  if (!raw) return null;
  const parts = raw.split(',').map(part => part.trim());
  if (parts.some(part => part !== '-' && !Number.isFinite(Number(part)))) return null;
  if (parts.length === 1) return { mode: 'all', value: Number(parts[0]) };
  return {
    mode: 'bands',
    bands: parts.map(part => (part === '-' ? null : Number(part)))
  };
}

/**
 * True when this pixel matches the ignore rule.
 * A single number matches only when every band equals it (black for "0").
 * A dash in a list skips that band.
 * @param {Array<number>} values
 * @param {object|null} spec
 * @returns {boolean}
 */
export function isIgnoredSample(values, spec) {
  if (!spec || !Array.isArray(values) || values.length === 0) return false;
  if (spec.mode === 'all') return values.every(value => Number(value) === spec.value);
  return spec.bands.every((rule, index) => rule == null || Number(values[index]) === rule);
}

function scaleToByte(value, min, max) {
  const lo = Number.isFinite(min) ? min : 0;
  const hi = Number.isFinite(max) ? max : 255;
  if (hi === lo) return 0;
  const scaled = ((Number(value) - lo) / (hi - lo)) * 255;
  return Math.max(0, Math.min(255, Math.round(scaled)));
}

/**
 * Color a pixel, or return null when it is nodata or matches the ignore rule.
 * @param {Array<number>} values
 * @param {object|null} spec
 * @param {{mins?: number[], maxs?: number[]}} [range]
 * @returns {string|null}
 */
export function colorForSamples(values, spec, range = {}) {
  if (!Array.isArray(values) || values.length === 0) return null;
  if (values.some(value => value == null || !Number.isFinite(Number(value)))) return null;
  if (isIgnoredSample(values, spec)) return null;
  const bands = values.slice(0, 3).map((value, index) => (
    scaleToByte(value, range.mins?.[index], range.maxs?.[index])
  ));
  if (bands.length === 1) return `rgb(${bands[0]}, ${bands[0]}, ${bands[0]})`;
  if (bands.length === 2) return `rgb(${bands[0]}, ${bands[1]}, 0)`;
  return `rgb(${bands[0]}, ${bands[1]}, ${bands[2]})`;
}

/**
 * Options for a local GeoTIFF layer.
 * @param {object} georaster
 * @param {string} [ignoreText]
 * @returns {object}
 */
export function geotiffLayerOptions(georaster, ignoreText = '') {
  const spec = parseIgnoreSpec(ignoreText);
  const options = {
    georaster,
    opacity: DEFAULT_LAYER_ALPHA,
    resolution: 256
  };
  if (spec) {
    const range = { mins: georaster?.mins, maxs: georaster?.maxs };
    options.pixelValuesToColorFn = (values) => colorForSamples(values, spec, range);
  }
  return options;
}
