/**
 * Desktop scale bar has a Label Font control.
 * The map scale label starts at the current 10px size.
 * A later size is stored in the browser and applied to the map scale label.
 */

export const SCALE_LABEL_FONT_STORAGE_KEY = 'jsmars.scaleLabelFontSize';
export const DEFAULT_SCALE_LABEL_FONT_SIZE = 10;
export const SCALE_LABEL_FONT_SIZES = [10, 12, 14, 16, 18];

/**
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeScaleLabelFontSize(value) {
  const size = Number(value);
  if (SCALE_LABEL_FONT_SIZES.includes(size)) return size;
  return DEFAULT_SCALE_LABEL_FONT_SIZE;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {number}
 */
export function readScaleLabelFontSize(storage) {
  if (!storage) return DEFAULT_SCALE_LABEL_FONT_SIZE;
  try {
    const raw = storage.getItem(SCALE_LABEL_FONT_STORAGE_KEY);
    if (raw == null) return DEFAULT_SCALE_LABEL_FONT_SIZE;
    return normalizeScaleLabelFontSize(Number(raw));
  } catch (err) {
    return DEFAULT_SCALE_LABEL_FONT_SIZE;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} size
 * @returns {number}
 */
export function writeScaleLabelFontSize(storage, size) {
  const next = normalizeScaleLabelFontSize(size);
  if (storage) {
    try {
      storage.setItem(SCALE_LABEL_FONT_STORAGE_KEY, String(next));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentSize = DEFAULT_SCALE_LABEL_FONT_SIZE;

function scaleLabel() {
  const control = document.querySelector('.planetary-scale-control');
  if (!control) return null;
  return [...control.children].find((el) => el.style.height !== '4px' && el.className !== 'scale-tick-marks') || null;
}

function applyScaleLabelFontSize(size) {
  currentSize = normalizeScaleLabelFontSize(size);
  const label = scaleLabel();
  if (!label) return;
  label.style.fontSize = `${currentSize}px`;
}

function ensureControl() {
  const host = document.getElementById('fixed-overlays');
  const card = host && host.querySelector('.titanium-card');
  if (!card || card.querySelector('#scale-label-font')) return;

  const row = document.createElement('label');
  row.id = 'scale-label-font';
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.padding = '4px 0';
  row.style.color = '#e2e8f0';
  row.style.fontSize = '13px';

  const title = document.createElement('span');
  title.textContent = 'Label Font';

  const select = document.createElement('select');
  select.id = 'scale-label-font-size';
  select.setAttribute('aria-label', 'Scale label font size');
  select.style.minHeight = '44px';
  select.style.minWidth = '88px';
  select.style.background = '#0f172a';
  select.style.color = '#fff';
  select.style.border = '1px solid #334155';
  SCALE_LABEL_FONT_SIZES.forEach((size) => {
    const option = document.createElement('option');
    option.value = String(size);
    option.textContent = `${size}px`;
    if (size === currentSize) option.selected = true;
    select.appendChild(option);
  });
  select.addEventListener('change', () => {
    const next = writeScaleLabelFontSize(window.localStorage, Number(select.value));
    select.value = String(next);
    applyScaleLabelFontSize(next);
  });

  row.appendChild(title);
  row.appendChild(select);
  card.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installScaleLabelFont() {
  if (installed) return true;
  if (!document.getElementById('fixed-overlays') || !document.querySelector('.planetary-scale-control')) return false;
  installed = true;
  currentSize = readScaleLabelFontSize(window.localStorage);
  ensureControl();
  applyScaleLabelFontSize(currentSize);
  const observer = new MutationObserver(() => {
    ensureControl();
    applyScaleLabelFontSize(currentSize);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return true;
}

export function scheduleScaleLabelFont() {
  let tries = 0;
  const tick = () => {
    if (installScaleLabelFont()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
