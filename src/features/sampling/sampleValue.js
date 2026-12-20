/**
 * Numeric sample readout from MapLView.getInvestigateData.
 * Desktop formats finite pixel values with DecimalFormat "0.00000"
 * (five fraction digits, half-even rounding, no grouping).
 */

const FRACTION_DIGITS = 5;
const PURE_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function formatHalfEven(value, digits) {
  const negative = value < 0;
  const scale = 10 ** digits;
  const scaled = Math.abs(value) * scale;
  const floor = Math.floor(scaled);
  const fraction = scaled - floor;
  const roundedInt = Math.abs(fraction - 0.5) < 1e-8
    ? (floor % 2 === 0 ? floor : floor + 1)
    : Math.round(scaled);
  if (roundedInt === 0) return (0).toFixed(digits);
  return `${negative ? '-' : ''}${(roundedInt / scale).toFixed(digits)}`;
}

/**
 * Format a finite number the way the desktop map readout does.
 * @param {number|string} value
 * @returns {string|null} Five-decimal text, or null when the value is not numeric.
 */
export function formatDesktopNumeric(value) {
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(n)) return null;
  return formatHalfEven(n, FRACTION_DIGITS);
}

/**
 * Show a sample value. Pure numbers use the desktop format. Other text is unchanged.
 * @param {unknown} value
 * @returns {string}
 */
export function displaySampleValue(value) {
  if (typeof value === 'number') {
    return formatDesktopNumeric(value) ?? '';
  }
  const text = value == null ? '' : String(value);
  if (PURE_NUMBER.test(text.trim())) {
    return formatDesktopNumeric(text) ?? text;
  }
  return text;
}

/**
 * Build the sample popup with text nodes so remote layer names and values stay text.
 * @param {{id: string|number, lat: number, lng: number, values?: Array<{name: string, value: unknown}>}} sample
 * @returns {HTMLDivElement}
 */
export function buildSamplePopup(sample) {
  const root = document.createElement('div');

  const title = document.createElement('strong');
  title.textContent = `Sample ${sample.id}`;
  root.appendChild(title);
  root.appendChild(document.createElement('br'));

  const coords = document.createElement('span');
  coords.textContent = `Lat: ${Number(sample.lat).toFixed(4)}, Lon: ${Number(sample.lng).toFixed(4)}`;
  root.appendChild(coords);
  root.appendChild(document.createElement('hr'));

  for (const entry of sample.values || []) {
    const line = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = `${entry.name}:`;
    line.appendChild(name);
    line.appendChild(document.createTextNode(` ${displaySampleValue(entry.value)}`));
    root.appendChild(line);
  }

  return root;
}
