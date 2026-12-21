/**
 * Desktop Lat/Lon Grid has a Label Font and Color control.
 * Labels start at the current 10px grid-label color. A later choice is stored
 * in the browser and applied to the coordinate labels on the main map.
 */

export const GRID_LABEL_STORAGE_KEY = 'jsmars.gridLabelStyle';
export const DEFAULT_GRID_LABEL_COLOR = '#38bdf8';
export const DEFAULT_GRID_LABEL_SIZE = 10;
export const GRID_LABEL_SIZES = [10, 12, 14, 16, 18];

/**
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeGridLabelColor(value) {
  const text = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toLowerCase();
  return DEFAULT_GRID_LABEL_COLOR;
}

/**
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeGridLabelSize(value) {
  const size = Number(value);
  if (GRID_LABEL_SIZES.includes(size)) return size;
  return DEFAULT_GRID_LABEL_SIZE;
}

/**
 * @param {{color?: unknown, size?: unknown}|null|undefined} raw
 * @returns {{color: string, size: number}}
 */
export function normalizeGridLabelStyle(raw) {
  return {
    color: normalizeGridLabelColor(raw && raw.color),
    size: normalizeGridLabelSize(raw && raw.size)
  };
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {{color: string, size: number}}
 */
export function readGridLabelStyle(storage) {
  if (!storage) return normalizeGridLabelStyle(null);
  try {
    const raw = storage.getItem(GRID_LABEL_STORAGE_KEY);
    if (!raw) return normalizeGridLabelStyle(null);
    return normalizeGridLabelStyle(JSON.parse(raw));
  } catch (err) {
    return normalizeGridLabelStyle(null);
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {{color?: unknown, size?: unknown}} style
 * @returns {{color: string, size: number}}
 */
export function writeGridLabelStyle(storage, style) {
  const next = normalizeGridLabelStyle(style);
  if (storage) {
    try {
      storage.setItem(GRID_LABEL_STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentStyle = normalizeGridLabelStyle(null);

function labelSpans() {
  return document.querySelectorAll('.grid-lat-label span, .grid-lon-label span');
}

function applyGridLabelStyle(style) {
  currentStyle = normalizeGridLabelStyle(style);
  labelSpans().forEach((span) => {
    span.style.color = currentStyle.color;
    span.style.fontSize = `${currentStyle.size}px`;
  });
}

function ensureControls() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-label-style')) return;
  const wrap = document.createElement('div');
  wrap.id = 'grid-label-style';
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '6px';

  const title = document.createElement('div');
  title.textContent = 'Label Font and Color';
  title.style.color = '#cbd5e1';
  title.style.fontSize = '12px';

  const row = document.createElement('div');
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.gap = '8px';
  row.style.minHeight = '44px';

  const colorLabel = document.createElement('label');
  colorLabel.style.display = 'flex';
  colorLabel.style.alignItems = 'center';
  colorLabel.style.gap = '6px';
  colorLabel.style.minHeight = '44px';
  colorLabel.style.color = '#94a3b8';
  colorLabel.style.fontSize = '13px';
  colorLabel.style.cursor = 'pointer';
  const color = document.createElement('input');
  color.type = 'color';
  color.id = 'grid-label-color';
  color.value = currentStyle.color;
  color.setAttribute('aria-label', 'Grid label color');
  color.style.width = '44px';
  color.style.height = '44px';
  color.style.padding = '0';
  color.style.border = '0';
  color.style.background = 'transparent';
  const colorText = document.createElement('span');
  colorText.textContent = 'Color';
  colorLabel.appendChild(color);
  colorLabel.appendChild(colorText);

  const sizeLabel = document.createElement('label');
  sizeLabel.style.display = 'flex';
  sizeLabel.style.alignItems = 'center';
  sizeLabel.style.gap = '6px';
  sizeLabel.style.minHeight = '44px';
  sizeLabel.style.flex = '1';
  sizeLabel.style.color = '#94a3b8';
  sizeLabel.style.fontSize = '13px';
  const sizeText = document.createElement('span');
  sizeText.textContent = 'Size';
  const size = document.createElement('select');
  size.id = 'grid-label-size';
  size.setAttribute('aria-label', 'Grid label size');
  size.style.minHeight = '44px';
  size.style.flex = '1';
  size.style.background = '#0f172a';
  size.style.color = '#fff';
  size.style.border = '1px solid #334155';
  GRID_LABEL_SIZES.forEach((value) => {
    const option = document.createElement('option');
    option.value = String(value);
    option.textContent = `${value}px`;
    if (value === currentStyle.size) option.selected = true;
    size.appendChild(option);
  });
  sizeLabel.appendChild(sizeText);
  sizeLabel.appendChild(size);

  const save = () => {
    const next = writeGridLabelStyle(window.localStorage, {
      color: color.value,
      size: size.value
    });
    color.value = next.color;
    size.value = String(next.size);
    applyGridLabelStyle(next);
  };
  color.addEventListener('input', save);
  size.addEventListener('change', save);

  row.appendChild(colorLabel);
  row.appendChild(sizeLabel);
  wrap.appendChild(title);
  wrap.appendChild(row);
  settings.appendChild(wrap);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridLabelStyle() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !document.getElementById('grid-settings')) return false;
  installed = true;
  currentStyle = readGridLabelStyle(window.localStorage);
  ensureControls();
  applyGridLabelStyle(currentStyle);
  const observer = new MutationObserver(() => {
    ensureControls();
    applyGridLabelStyle(currentStyle);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return true;
}

export function scheduleGridLabelStyle() {
  let tries = 0;
  const tick = () => {
    if (installGridLabelStyle()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
