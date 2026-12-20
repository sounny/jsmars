/**
 * Desktop Minor Lines have their own line width from 1 to 10.
 * Minor lines start at the current width of 1. A later choice is stored
 * in the browser and applied to the dashed minor lines.
 */

export const GRID_MINOR_WIDTH_STORAGE_KEY = 'jsmars.gridMinorWidth';
export const GRID_MINOR_WIDTH_DEFAULT = 1;

/**
 * @param {unknown} value
 * @returns {number|null}
 */
export function normalizeGridMinorWidth(value) {
  const width = Number(value);
  if (Number.isInteger(width) && width >= 1 && width <= 10) return width;
  return null;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {number|null}
 */
export function readGridMinorWidth(storage) {
  if (!storage) return null;
  try {
    return normalizeGridMinorWidth(storage.getItem(GRID_MINOR_WIDTH_STORAGE_KEY));
  } catch (err) {
    return null;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} width
 * @returns {number|null}
 */
export function writeGridMinorWidth(storage, width) {
  const next = normalizeGridMinorWidth(width);
  if (storage && next != null) {
    try {
      storage.setItem(GRID_MINOR_WIDTH_STORAGE_KEY, String(next));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentWidth = null;

function minorPaths() {
  return [...document.querySelectorAll('.leaflet-overlay-pane path')].filter((path) => {
    const dash = path.getAttribute('stroke-dasharray') || '';
    return dash.replace(/\s+/g, '') === '2,4';
  });
}

function applyGridMinorWidth(width) {
  currentWidth = normalizeGridMinorWidth(width);
  if (currentWidth == null) return;
  const stroke = String(currentWidth);
  minorPaths().forEach((path) => {
    if (path.getAttribute('stroke-width') !== stroke) path.setAttribute('stroke-width', stroke);
  });
}

function ensureControl() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-minor-width')) return;
  const row = document.createElement('label');
  row.className = 'grid-minor-width-row';
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.color = '#94a3b8';
  row.style.fontSize = '13px';
  row.style.cursor = 'pointer';
  const text = document.createElement('span');
  text.textContent = 'Minor Line Width';
  const select = document.createElement('select');
  select.id = 'grid-minor-width';
  select.setAttribute('aria-label', 'Minor grid line width');
  select.style.minHeight = '44px';
  select.style.minWidth = '64px';
  select.style.padding = '4px 8px';
  select.style.background = '#0f172a';
  select.style.color = '#fff';
  select.style.border = '1px solid #334155';
  for (let width = 1; width <= 10; width += 1) {
    const option = document.createElement('option');
    option.value = String(width);
    option.textContent = String(width);
    select.appendChild(option);
  }
  select.value = String(currentWidth || GRID_MINOR_WIDTH_DEFAULT);
  select.addEventListener('change', () => {
    const next = writeGridMinorWidth(window.localStorage, select.value);
    if (next != null) applyGridMinorWidth(next);
  });
  row.appendChild(text);
  row.appendChild(select);
  settings.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridMinorWidth() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !document.getElementById('grid-settings')) return false;
  installed = true;
  currentWidth = readGridMinorWidth(window.localStorage);
  ensureControl();
  applyGridMinorWidth(currentWidth);
  const later = () => window.setTimeout(() => applyGridMinorWidth(currentWidth), 0);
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
    applyGridMinorWidth(currentWidth);
  });
  observer.observe(pane, { childList: true, subtree: true });
  observer.observe(document.getElementById('grid-settings'), { childList: true });
  return true;
}

export function scheduleGridMinorWidth() {
  let tries = 0;
  const tick = () => {
    if (installGridMinorWidth()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
