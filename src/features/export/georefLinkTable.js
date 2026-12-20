/**
 * Desktop corner link table from GeoreferenceFileExport.saveTextFile.
 * Pixel y grows upward: (0, height) is the northwest corner of the map view.
 * The corners are the same bounds the world file uses.
 */

/**
 * Java's default number text. Whole values keep one decimal digit.
 * @param {number} value
 * @returns {string}
 */
export function javaDouble(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'NaN';
  if (Object.is(n, -0)) return '-0.0';
  const text = String(n).replace('e', 'E').replace('E+', 'E');
  if (/^-?\d+$/.test(text)) return `${text}.0`;
  return text;
}

/**
 * Four-line link table. The second row's x is the desktop literal `0.000`.
 * @param {{west:number, east:number, south:number, north:number, width:number, height:number}} corners
 * @returns {string|null}
 */
export function formatLinkTable(corners) {
  const west = Number(corners?.west);
  const east = Number(corners?.east);
  const south = Number(corners?.south);
  const north = Number(corners?.north);
  const width = Number(corners?.width);
  const height = Number(corners?.height);
  if (![west, east, south, north, width, height].every(Number.isFinite)) return null;
  if (width <= 0 || height <= 0) return null;

  const w = javaDouble(width);
  const h = javaDouble(height);
  const wLon = javaDouble(west);
  const eLon = javaDouble(east);
  const sLat = javaDouble(south);
  const nLat = javaDouble(north);

  return [
    `0.0000\t${h}\t${wLon}\t${nLat}`,
    `0.000\t0.0000\t${wLon}\t${sLat}`,
    `${w}\t${h}\t${eLon}\t${nLat}`,
    `${w}\t0.0000\t${eLon}\t${sLat}`
  ].join('\n');
}

function mapCorners(map) {
  const bounds = map.getBounds();
  const size = map.getSize();
  return {
    west: bounds.getWest(),
    east: bounds.getEast(),
    south: bounds.getSouth(),
    north: bounds.getNorth(),
    width: size.x,
    height: size.y
  };
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Add the link-table button under Export Map.
 * @param {ParentNode} [root]
 * @returns {HTMLButtonElement|null}
 */
export function installGeorefLinkTable(root = document) {
  const worldBtn = root.querySelector?.('#export-world-btn') || root.getElementById?.('export-world-btn');
  if (!worldBtn || worldBtn.parentElement?.querySelector('#export-link-btn')) {
    return worldBtn?.parentElement?.querySelector('#export-link-btn') || null;
  }

  const button = document.createElement('button');
  button.id = 'export-link-btn';
  button.type = 'button';
  button.className = 'tool-btn';
  button.style.fontSize = '11px';
  button.textContent = 'Export Link Table (.txt)';

  const preview = document.createElement('pre');
  preview.id = 'georef-link-preview';
  preview.style.cssText = 'margin:0; white-space:pre-wrap; font-size:10px; color:#94a3b8;';
  preview.textContent = 'Corner link table: pixel x, pixel y, longitude, latitude.';

  button.addEventListener('click', () => {
    const map = window.jmars?.map;
    if (!map) {
      preview.textContent = 'Map is not ready.';
      return;
    }
    const text = formatLinkTable(mapCorners(map));
    if (!text) {
      preview.textContent = 'The current view has no link-table corners.';
      return;
    }
    downloadText(`jsmars_map_${Date.now()}.txt`, text);
    preview.textContent = text;
  });

  worldBtn.insertAdjacentElement('afterend', preview);
  worldBtn.insertAdjacentElement('afterend', button);
  return button;
}
