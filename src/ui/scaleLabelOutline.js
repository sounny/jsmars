/**
 * Desktop scale bar Label Font chooser can set an outline color.
 * The map scale label starts with no outline.
 * A chosen outline color is stored in the browser and drawn around the label.
 */

export const SCALE_LABEL_OUTLINE_STORAGE_KEY = 'jsmars.scaleLabelOutline';
export const SCALE_LABEL_OUTLINE_PICKER_START = '#0f172a';

/**
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeScaleLabelOutline(value) {
  const text = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toLowerCase();
  return null;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {string|null}
 */
export function readScaleLabelOutline(storage) {
  if (!storage) return null;
  try {
    return normalizeScaleLabelOutline(storage.getItem(SCALE_LABEL_OUTLINE_STORAGE_KEY));
  } catch (err) {
    return null;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} color
 * @returns {string|null}
 */
export function writeScaleLabelOutline(storage, color) {
  const next = normalizeScaleLabelOutline(color);
  if (storage && next) {
    try {
      storage.setItem(SCALE_LABEL_OUTLINE_STORAGE_KEY, next);
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

/**
 * @param {string|null} color
 * @returns {string}
 */
export function scaleLabelOutlineShadow(color) {
  const next = normalizeScaleLabelOutline(color);
  if (!next) return 'none';
  return `-1px -1px 0 ${next}, 1px -1px 0 ${next}, -1px 1px 0 ${next}, 1px 1px 0 ${next}`;
}

let currentOutline = null;

function scaleLabel() {
  const control = document.querySelector('.planetary-scale-control');
  if (!control) return null;
  return [...control.children].find((el) => el.style.height !== '4px') || null;
}

function applyScaleLabelOutline(color) {
  currentOutline = normalizeScaleLabelOutline(color);
  const label = scaleLabel();
  if (!label) return;
  label.style.textShadow = scaleLabelOutlineShadow(currentOutline);
}

function ensureControl() {
  const host = document.getElementById('fixed-overlays');
  const card = host && host.querySelector('.titanium-card');
  if (!card || card.querySelector('#scale-label-outline')) return;

  const row = document.createElement('div');
  row.className = 'scale-label-outline-row';
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.padding = '4px 0';

  const label = document.createElement('label');
  label.htmlFor = 'scale-label-outline';
  label.style.display = 'flex';
  label.style.flexDirection = 'column';
  label.style.gap = '2px';
  label.style.cursor = 'pointer';
  const title = document.createElement('span');
  title.textContent = 'Label Outline';
  title.style.color = '#e2e8f0';
  title.style.fontSize = '13px';
  const hint = document.createElement('span');
  hint.textContent = 'Scale label outline';
  hint.style.color = '#94a3b8';
  hint.style.fontSize = '11px';
  label.appendChild(title);
  label.appendChild(hint);

  const input = document.createElement('input');
  input.type = 'color';
  input.id = 'scale-label-outline';
  input.value = currentOutline || SCALE_LABEL_OUTLINE_PICKER_START;
  input.setAttribute('aria-label', 'Scale label outline color');
  input.style.width = '44px';
  input.style.height = '44px';
  input.style.padding = '0';
  input.style.border = '0';
  input.style.background = 'transparent';
  input.addEventListener('input', () => {
    const next = writeScaleLabelOutline(window.localStorage, input.value);
    if (next) applyScaleLabelOutline(next);
  });

  row.appendChild(label);
  row.appendChild(input);
  card.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installScaleLabelOutline() {
  if (installed) return true;
  if (!document.getElementById('fixed-overlays') || !document.querySelector('.planetary-scale-control')) return false;
  installed = true;
  currentOutline = readScaleLabelOutline(window.localStorage);
  ensureControl();
  applyScaleLabelOutline(currentOutline);
  const observer = new MutationObserver(() => {
    ensureControl();
    applyScaleLabelOutline(currentOutline);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return true;
}

export function scheduleScaleLabelOutline() {
  let tries = 0;
  const tick = () => {
    if (installScaleLabelOutline()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
