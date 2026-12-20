/**
 * Desktop scale bar Label Font chooser also sets the label color.
 * The map scale label keeps its current color until a color is chosen.
 * The chosen color is stored in the browser and applied to the map scale label.
 */

export const SCALE_LABEL_COLOR_STORAGE_KEY = 'jsmars.scaleLabelColor';
export const SCALE_LABEL_COLOR_PICKER_START = '#38bdf8';

/**
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeScaleLabelColor(value) {
  const text = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toLowerCase();
  return null;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {string|null}
 */
export function readScaleLabelColor(storage) {
  if (!storage) return null;
  try {
    return normalizeScaleLabelColor(storage.getItem(SCALE_LABEL_COLOR_STORAGE_KEY));
  } catch (err) {
    return null;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} color
 * @returns {string|null}
 */
export function writeScaleLabelColor(storage, color) {
  const next = normalizeScaleLabelColor(color);
  if (storage && next) {
    try {
      storage.setItem(SCALE_LABEL_COLOR_STORAGE_KEY, next);
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentColor = null;

function scaleLabel() {
  const control = document.querySelector('.planetary-scale-control');
  if (!control) return null;
  return [...control.children].find((el) => el.style.height !== '4px') || null;
}

function applyScaleLabelColor(color) {
  currentColor = normalizeScaleLabelColor(color);
  const label = scaleLabel();
  if (!label || !currentColor) return;
  label.style.color = currentColor;
}

function ensureControl() {
  const host = document.getElementById('fixed-overlays');
  const card = host && host.querySelector('.titanium-card');
  if (!card || card.querySelector('#scale-label-color')) return;

  const row = document.createElement('div');
  row.className = 'scale-label-color-row';
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.padding = '4px 0';

  const label = document.createElement('label');
  label.htmlFor = 'scale-label-color';
  label.style.display = 'flex';
  label.style.flexDirection = 'column';
  label.style.gap = '2px';
  label.style.cursor = 'pointer';
  const title = document.createElement('span');
  title.textContent = 'Label Color';
  title.style.color = '#e2e8f0';
  title.style.fontSize = '13px';
  const hint = document.createElement('span');
  hint.textContent = 'Scale label';
  hint.style.color = '#94a3b8';
  hint.style.fontSize = '11px';
  label.appendChild(title);
  label.appendChild(hint);

  const input = document.createElement('input');
  input.type = 'color';
  input.id = 'scale-label-color';
  input.value = currentColor || SCALE_LABEL_COLOR_PICKER_START;
  input.setAttribute('aria-label', 'Scale label color');
  input.style.width = '44px';
  input.style.height = '44px';
  input.style.padding = '0';
  input.style.border = '0';
  input.style.background = 'transparent';
  input.addEventListener('input', () => {
    const next = writeScaleLabelColor(window.localStorage, input.value);
    if (next) applyScaleLabelColor(next);
  });

  row.appendChild(label);
  row.appendChild(input);
  card.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installScaleLabelColor() {
  if (installed) return true;
  if (!document.getElementById('fixed-overlays') || !document.querySelector('.planetary-scale-control')) return false;
  installed = true;
  currentColor = readScaleLabelColor(window.localStorage);
  ensureControl();
  applyScaleLabelColor(currentColor);
  const observer = new MutationObserver(() => {
    ensureControl();
    applyScaleLabelColor(currentColor);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return true;
}

export function scheduleScaleLabelColor() {
  let tries = 0;
  const tick = () => {
    if (installScaleLabelColor()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
