/**
 * Desktop Minor Lines have their own grid line color.
 * Minor lines keep the current color until a color is chosen.
 * The chosen color is stored in the browser and painted on the dashed minor lines.
 */

export const GRID_MINOR_COLOR_STORAGE_KEY = 'jsmars.gridMinorColor';
export const GRID_MINOR_COLOR_PICKER_START = '#0284c7';

/**
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeGridMinorColor(value) {
  const text = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toLowerCase();
  return null;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {string|null}
 */
export function readGridMinorColor(storage) {
  if (!storage) return null;
  try {
    return normalizeGridMinorColor(storage.getItem(GRID_MINOR_COLOR_STORAGE_KEY));
  } catch (err) {
    return null;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} color
 * @returns {string|null}
 */
export function writeGridMinorColor(storage, color) {
  const next = normalizeGridMinorColor(color);
  if (storage && next) {
    try {
      storage.setItem(GRID_MINOR_COLOR_STORAGE_KEY, next);
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentColor = null;

function minorPaths() {
  return [...document.querySelectorAll('.leaflet-overlay-pane path')].filter((path) => {
    const dash = path.getAttribute('stroke-dasharray') || '';
    return dash.replace(/\s+/g, '') === '2,4';
  });
}

function applyGridMinorColor(color) {
  currentColor = normalizeGridMinorColor(color);
  if (!currentColor) return;
  minorPaths().forEach((path) => {
    if (path.getAttribute('stroke') !== currentColor) path.setAttribute('stroke', currentColor);
  });
}

function ensureControl() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-minor-color')) return;
  const row = document.createElement('label');
  row.className = 'grid-minor-color-row';
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.color = '#94a3b8';
  row.style.fontSize = '13px';
  row.style.cursor = 'pointer';
  const text = document.createElement('span');
  text.textContent = 'Minor Line Color';
  const input = document.createElement('input');
  input.type = 'color';
  input.id = 'grid-minor-color';
  input.value = currentColor || GRID_MINOR_COLOR_PICKER_START;
  input.setAttribute('aria-label', 'Minor grid line color');
  input.style.width = '44px';
  input.style.height = '44px';
  input.style.padding = '0';
  input.style.border = '0';
  input.style.background = 'transparent';
  input.addEventListener('input', () => {
    const next = writeGridMinorColor(window.localStorage, input.value);
    if (next) applyGridMinorColor(next);
  });
  row.appendChild(text);
  row.appendChild(input);
  settings.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridMinorColor() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !document.getElementById('grid-settings')) return false;
  installed = true;
  currentColor = readGridMinorColor(window.localStorage);
  ensureControl();
  applyGridMinorColor(currentColor);
  const later = () => window.setTimeout(() => applyGridMinorColor(currentColor), 0);
  document.getElementById('grid-toggle-btn').addEventListener('click', later);
  document.getElementById('grid-show-minor')?.addEventListener('change', later);
  const map = window.jmars && window.jmars.map;
  if (map) {
    map.on('moveend', later);
    map.on('zoomend', later);
  }
  const pane = document.querySelector('.leaflet-overlay-pane') || document.body;
  const observer = new MutationObserver(() => {
    ensureControl();
    applyGridMinorColor(currentColor);
  });
  observer.observe(pane, { childList: true, subtree: true });
  observer.observe(document.getElementById('grid-settings'), { childList: true });
  return true;
}

export function scheduleGridMinorColor() {
  let tries = 0;
  const tick = () => {
    if (installGridMinorColor()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
