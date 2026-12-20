/**
 * Desktop grid Label Font and Color includes an outline color.
 * Coordinate labels start with no outline. A later choice is stored
 * in the browser and drawn as a text outline on the main-map labels.
 */

export const GRID_LABEL_OUTLINE_STORAGE_KEY = 'jsmars.gridLabelOutline';
export const GRID_LABEL_OUTLINE_PICKER_START = '#000000';

/**
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeGridLabelOutline(value) {
  const text = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toLowerCase();
  return null;
}

/**
 * @param {string} color
 * @returns {string}
 */
export function gridLabelOutlineShadow(color) {
  const next = normalizeGridLabelOutline(color);
  if (!next) return '';
  return `-1px -1px 0 ${next}, 1px -1px 0 ${next}, -1px 1px 0 ${next}, 1px 1px 0 ${next}`;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {string|null}
 */
export function readGridLabelOutline(storage) {
  if (!storage) return null;
  try {
    return normalizeGridLabelOutline(storage.getItem(GRID_LABEL_OUTLINE_STORAGE_KEY));
  } catch (err) {
    return null;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} color
 * @returns {string|null}
 */
export function writeGridLabelOutline(storage, color) {
  const next = normalizeGridLabelOutline(color);
  if (storage && next) {
    try {
      storage.setItem(GRID_LABEL_OUTLINE_STORAGE_KEY, next);
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentOutline = null;

function labelSpans() {
  return document.querySelectorAll('.grid-lat-label span, .grid-lon-label span');
}

function applyGridLabelOutline(color) {
  currentOutline = normalizeGridLabelOutline(color);
  if (!currentOutline) return;
  const shadow = gridLabelOutlineShadow(currentOutline);
  labelSpans().forEach((span) => {
    if (span.style.textShadow !== shadow) span.style.textShadow = shadow;
  });
}

function ensureControl() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-label-outline')) return;
  const row = document.createElement('label');
  row.className = 'grid-label-outline-row';
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.color = '#94a3b8';
  row.style.fontSize = '13px';
  row.style.cursor = 'pointer';
  const text = document.createElement('span');
  text.textContent = 'Label Outline';
  const input = document.createElement('input');
  input.type = 'color';
  input.id = 'grid-label-outline';
  input.value = currentOutline || GRID_LABEL_OUTLINE_PICKER_START;
  input.setAttribute('aria-label', 'Grid label outline color');
  input.style.width = '44px';
  input.style.height = '44px';
  input.style.padding = '0';
  input.style.border = '0';
  input.style.background = 'transparent';
  input.addEventListener('input', () => {
    const next = writeGridLabelOutline(window.localStorage, input.value);
    if (next) applyGridLabelOutline(next);
  });
  row.appendChild(text);
  row.appendChild(input);
  settings.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridLabelOutline() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !document.getElementById('grid-settings')) return false;
  installed = true;
  currentOutline = readGridLabelOutline(window.localStorage);
  ensureControl();
  applyGridLabelOutline(currentOutline);
  const later = () => window.setTimeout(() => applyGridLabelOutline(currentOutline), 0);
  document.getElementById('grid-toggle-btn').addEventListener('click', later);
  document.getElementById('grid-show-labels')?.addEventListener('change', later);
  const map = window.jmars && window.jmars.map;
  if (map) {
    map.on('moveend', later);
    map.on('zoomend', later);
  }
  const pane = document.querySelector('.leaflet-marker-pane') || document.body;
  const observer = new MutationObserver(() => {
    ensureControl();
    applyGridLabelOutline(currentOutline);
  });
  observer.observe(pane, { childList: true, subtree: true });
  observer.observe(document.getElementById('grid-settings'), { childList: true });
  return true;
}

export function scheduleGridLabelOutline() {
  let tries = 0;
  const tick = () => {
    if (installGridLabelOutline()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
