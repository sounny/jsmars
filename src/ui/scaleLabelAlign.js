/**
 * Desktop scale bar has Label Alignment controls.
 * The label starts above the ruler and centered, matching the desktop default.
 * A later choice is stored in the browser and applied to the map scale bar.
 */

export const SCALE_LABEL_ALIGN_STORAGE_KEY = 'jsmars.scaleLabelAlign';
export const SCALE_LABEL_VERTICAL = ['above', 'below'];
export const SCALE_LABEL_HORIZONTAL = ['left', 'center', 'right'];

/**
 * @param {{vertical?: unknown, horizontal?: unknown}|null|undefined} raw
 * @returns {{vertical: string, horizontal: string}}
 */
export function normalizeScaleLabelAlign(raw) {
  const vertical = SCALE_LABEL_VERTICAL.includes(raw && raw.vertical) ? raw.vertical : 'above';
  const horizontal = SCALE_LABEL_HORIZONTAL.includes(raw && raw.horizontal) ? raw.horizontal : 'center';
  return { vertical, horizontal };
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {{vertical: string, horizontal: string}}
 */
export function readScaleLabelAlign(storage) {
  if (!storage) return normalizeScaleLabelAlign(null);
  try {
    const raw = storage.getItem(SCALE_LABEL_ALIGN_STORAGE_KEY);
    if (!raw) return normalizeScaleLabelAlign(null);
    return normalizeScaleLabelAlign(JSON.parse(raw));
  } catch (err) {
    return normalizeScaleLabelAlign(null);
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {{vertical?: unknown, horizontal?: unknown}} align
 * @returns {{vertical: string, horizontal: string}}
 */
export function writeScaleLabelAlign(storage, align) {
  const next = normalizeScaleLabelAlign(align);
  if (storage) {
    try {
      storage.setItem(SCALE_LABEL_ALIGN_STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentAlign = normalizeScaleLabelAlign(null);

function scaleParts() {
  const control = document.querySelector('.planetary-scale-control');
  if (!control || control.children.length < 2) return null;
  const first = control.children[0];
  const second = control.children[1];
  const label = first.tagName === 'DIV' && second.tagName === 'DIV'
    ? (first.style.height === '4px' ? second : first)
    : null;
  const bar = label === first ? second : first;
  if (!label || !bar) return null;
  return { control, label, bar };
}

function applyScaleLabelAlign(align) {
  currentAlign = normalizeScaleLabelAlign(align);
  const parts = scaleParts();
  if (!parts) return;
  parts.label.style.textAlign = currentAlign.horizontal;
  if (currentAlign.vertical === 'below') {
    parts.label.style.marginBottom = '0';
    parts.label.style.marginTop = '2px';
    if (parts.control.lastElementChild !== parts.label) parts.control.appendChild(parts.label);
  } else {
    parts.label.style.marginTop = '0';
    parts.label.style.marginBottom = '2px';
    if (parts.control.firstElementChild !== parts.label) parts.control.insertBefore(parts.label, parts.bar);
  }
}

function makeSelect(id, labelText, values, current) {
  const wrap = document.createElement('label');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '4px';
  wrap.style.flex = '1';
  wrap.style.color = '#94a3b8';
  wrap.style.fontSize = '12px';
  const caption = document.createElement('span');
  caption.textContent = labelText;
  const select = document.createElement('select');
  select.id = id;
  select.setAttribute('aria-label', labelText);
  select.style.minHeight = '44px';
  select.style.background = '#0f172a';
  select.style.color = '#fff';
  select.style.border = '1px solid #334155';
  values.forEach((value) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value === 'above' ? 'Above Scalebar' : value === 'below' ? 'Below Scalebar' : value[0].toUpperCase() + value.slice(1);
    if (value === current) option.selected = true;
    select.appendChild(option);
  });
  wrap.appendChild(caption);
  wrap.appendChild(select);
  return { wrap, select };
}

function ensureControl() {
  const host = document.getElementById('fixed-overlays');
  const card = host && host.querySelector('.titanium-card');
  if (!card || card.querySelector('#scale-label-align')) return;

  const block = document.createElement('div');
  block.id = 'scale-label-align';
  block.style.display = 'flex';
  block.style.flexDirection = 'column';
  block.style.gap = '6px';
  block.style.padding = '6px 0';

  const title = document.createElement('div');
  title.textContent = 'Label Alignment';
  title.style.color = '#e2e8f0';
  title.style.fontSize = '13px';

  const row = document.createElement('div');
  row.style.display = 'flex';
  row.style.gap = '8px';

  const vertical = makeSelect('scale-label-vertical', 'Vertical', SCALE_LABEL_VERTICAL, currentAlign.vertical);
  const horizontal = makeSelect('scale-label-horizontal', 'Horizontal', SCALE_LABEL_HORIZONTAL, currentAlign.horizontal);
  const save = () => {
    const next = writeScaleLabelAlign(window.localStorage, {
      vertical: vertical.select.value,
      horizontal: horizontal.select.value
    });
    vertical.select.value = next.vertical;
    horizontal.select.value = next.horizontal;
    applyScaleLabelAlign(next);
  };
  vertical.select.addEventListener('change', save);
  horizontal.select.addEventListener('change', save);

  row.appendChild(vertical.wrap);
  row.appendChild(horizontal.wrap);
  block.appendChild(title);
  block.appendChild(row);
  card.appendChild(block);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installScaleLabelAlign() {
  if (installed) return true;
  if (!document.getElementById('fixed-overlays') || !document.querySelector('.planetary-scale-control')) return false;
  installed = true;
  currentAlign = readScaleLabelAlign(window.localStorage);
  ensureControl();
  applyScaleLabelAlign(currentAlign);
  const observer = new MutationObserver(() => {
    ensureControl();
    applyScaleLabelAlign(currentAlign);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return true;
}

export function scheduleScaleLabelAlign() {
  let tries = 0;
  const tick = () => {
    if (installScaleLabelAlign()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
