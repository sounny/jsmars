/**
 * Desktop scale bar has a Ruler Color control.
 * The map scale bar keeps its current two-tone look until a color is chosen.
 * The chosen color is stored in the browser and painted on the map ruler.
 */

export const SCALE_RULER_STORAGE_KEY = 'jsmars.scaleRulerColor';
export const SCALE_RULER_PICKER_START = '#38bdf8';

/**
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeScaleRulerColor(value) {
  const text = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toLowerCase();
  return null;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {string|null}
 */
export function readScaleRulerColor(storage) {
  if (!storage) return null;
  try {
    return normalizeScaleRulerColor(storage.getItem(SCALE_RULER_STORAGE_KEY));
  } catch (err) {
    return null;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} color
 * @returns {string|null}
 */
export function writeScaleRulerColor(storage, color) {
  const next = normalizeScaleRulerColor(color);
  if (storage && next) {
    try {
      storage.setItem(SCALE_RULER_STORAGE_KEY, next);
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentColor = null;

function rulerBar() {
  const control = document.querySelector('.planetary-scale-control');
  if (!control) return null;
  return control.children[1] || null;
}

function applyScaleRulerColor(color) {
  currentColor = normalizeScaleRulerColor(color);
  const bar = rulerBar();
  if (!bar || !currentColor) return;
  bar.style.background = currentColor;
}

function ensureControl() {
  const host = document.getElementById('fixed-overlays');
  const card = host && host.querySelector('.titanium-card');
  if (!card || card.querySelector('#scale-ruler-color')) return;

  const row = document.createElement('div');
  row.className = 'scale-ruler-color-row';
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.padding = '4px 0';

  const label = document.createElement('label');
  label.htmlFor = 'scale-ruler-color';
  label.style.display = 'flex';
  label.style.flexDirection = 'column';
  label.style.gap = '2px';
  label.style.cursor = 'pointer';
  const title = document.createElement('span');
  title.textContent = 'Ruler Color';
  title.style.color = '#e2e8f0';
  title.style.fontSize = '13px';
  const hint = document.createElement('span');
  hint.textContent = 'Map scale bar';
  hint.style.color = '#94a3b8';
  hint.style.fontSize = '11px';
  label.appendChild(title);
  label.appendChild(hint);

  const input = document.createElement('input');
  input.type = 'color';
  input.id = 'scale-ruler-color';
  input.value = currentColor || SCALE_RULER_PICKER_START;
  input.setAttribute('aria-label', 'Scale bar ruler color');
  input.style.width = '44px';
  input.style.height = '44px';
  input.style.padding = '0';
  input.style.border = '0';
  input.style.background = 'transparent';
  input.addEventListener('input', () => {
    const next = writeScaleRulerColor(window.localStorage, input.value);
    if (next) applyScaleRulerColor(next);
  });

  row.appendChild(label);
  row.appendChild(input);
  card.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installScaleRulerColor() {
  if (installed) return true;
  if (!document.getElementById('fixed-overlays') || !document.querySelector('.planetary-scale-control')) return false;
  installed = true;
  currentColor = readScaleRulerColor(window.localStorage);
  ensureControl();
  applyScaleRulerColor(currentColor);
  const observer = new MutationObserver(() => {
    ensureControl();
    applyScaleRulerColor(currentColor);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return true;
}

export function scheduleScaleRulerColor() {
  let tries = 0;
  const tick = () => {
    if (installScaleRulerColor()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
