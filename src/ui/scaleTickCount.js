/**
 * Desktop scale bar has a Tick Count control from 0 to 25.
 * Ticks appear only when the count is at least 2, matching the desktop ruler.
 * The count starts at 0, so the map scale bar stays unchanged until ticks are added.
 */

export const SCALE_TICK_STORAGE_KEY = 'jsmars.scaleTickCount';
export const SCALE_TICK_MIN = 0;
export const SCALE_TICK_MAX = 25;

/**
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeScaleTickCount(value) {
  const count = Number(value);
  if (!Number.isInteger(count)) return 0;
  if (count < SCALE_TICK_MIN || count > SCALE_TICK_MAX) return 0;
  return count;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {number}
 */
export function readScaleTickCount(storage) {
  if (!storage) return 0;
  try {
    const raw = storage.getItem(SCALE_TICK_STORAGE_KEY);
    if (raw == null) return 0;
    return normalizeScaleTickCount(Number(raw));
  } catch (err) {
    return 0;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} count
 * @returns {number}
 */
export function writeScaleTickCount(storage, count) {
  const next = normalizeScaleTickCount(count);
  if (storage) {
    try {
      storage.setItem(SCALE_TICK_STORAGE_KEY, String(next));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

/**
 * Desktop draws ticks only when the count is at least 2.
 * @param {number} count
 * @returns {boolean}
 */
export function scaleTicksVisible(count) {
  return normalizeScaleTickCount(count) >= 2;
}

let currentCount = 0;
let applying = false;
let drawnKey = '';

function scaleBar() {
  const control = document.querySelector('.planetary-scale-control');
  if (!control) return null;
  return [...control.children].find((el) => el.style.height === '4px') || null;
}

function applyScaleTickCount(count) {
  if (applying) return;
  currentCount = normalizeScaleTickCount(count);
  const control = document.querySelector('.planetary-scale-control');
  const bar = scaleBar();
  if (!control || !bar) return;
  const barRect = bar.getBoundingClientRect();
  const key = `${currentCount}:${Math.round(barRect.width)}:${Math.round(barRect.left)}`;
  const ticks = control.querySelector('.scale-tick-marks');
  if (key === drawnKey && ((scaleTicksVisible(currentCount) && ticks) || (!scaleTicksVisible(currentCount) && !ticks))) {
    return;
  }
  applying = true;
  control.style.position = 'relative';
  if (!scaleTicksVisible(currentCount)) {
    if (ticks) ticks.remove();
    drawnKey = key;
    applying = false;
    return;
  }
  let layer = ticks;
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'scale-tick-marks';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.position = 'absolute';
    layer.style.pointerEvents = 'none';
    control.appendChild(layer);
  }
  const controlRect = control.getBoundingClientRect();
  layer.style.left = `${barRect.left - controlRect.left}px`;
  layer.style.top = `${barRect.top - controlRect.top - 3}px`;
  layer.style.width = `${barRect.width}px`;
  layer.style.height = '10px';
  layer.replaceChildren();
  for (let i = 0; i < currentCount; i++) {
    const tick = document.createElement('span');
    const ratio = i / (currentCount - 1);
    tick.style.position = 'absolute';
    tick.style.left = `calc(${ratio * 100}% - 1px)`;
    tick.style.top = '0';
    tick.style.width = '2px';
    tick.style.height = '10px';
    tick.style.background = '#e2e8f0';
    layer.appendChild(tick);
  }
  drawnKey = key;
  applying = false;
}

function ensureControl() {
  const host = document.getElementById('fixed-overlays');
  const card = host && host.querySelector('.titanium-card');
  if (!card || card.querySelector('#scale-tick-count')) return;

  const row = document.createElement('div');
  row.className = 'scale-tick-count-row';
  row.style.display = 'flex';
  row.style.flexDirection = 'column';
  row.style.gap = '4px';
  row.style.padding = '6px 0';

  const label = document.createElement('label');
  label.htmlFor = 'scale-tick-count';
  label.style.display = 'flex';
  label.style.justifyContent = 'space-between';
  label.style.color = '#e2e8f0';
  label.style.fontSize = '13px';
  const title = document.createElement('span');
  title.textContent = 'Tick Count';
  const value = document.createElement('span');
  value.id = 'scale-tick-count-value';
  value.textContent = String(currentCount);
  label.appendChild(title);
  label.appendChild(value);

  const input = document.createElement('input');
  input.type = 'range';
  input.id = 'scale-tick-count';
  input.min = String(SCALE_TICK_MIN);
  input.max = String(SCALE_TICK_MAX);
  input.step = '1';
  input.value = String(currentCount);
  input.setAttribute('aria-label', 'Scale bar tick count');
  input.style.width = '100%';
  input.style.minHeight = '44px';
  input.addEventListener('input', () => {
    const next = writeScaleTickCount(window.localStorage, Number(input.value));
    input.value = String(next);
    value.textContent = String(next);
    applyScaleTickCount(next);
  });

  row.appendChild(label);
  row.appendChild(input);
  card.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installScaleTickCount() {
  if (installed) return true;
  if (!document.getElementById('fixed-overlays') || !document.querySelector('.planetary-scale-control')) return false;
  installed = true;
  currentCount = readScaleTickCount(window.localStorage);
  ensureControl();
  applyScaleTickCount(currentCount);
  const observer = new MutationObserver(() => {
    ensureControl();
    applyScaleTickCount(currentCount);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  const bar = scaleBar();
  if (bar) observer.observe(bar, { attributes: true, attributeFilter: ['style'] });
  const map = window.jmars && window.jmars.map;
  if (map) {
    map.on('moveend', () => applyScaleTickCount(currentCount));
    map.on('zoomend', () => applyScaleTickCount(currentCount));
  }
  return true;
}

export function scheduleScaleTickCount() {
  let tries = 0;
  const tick = () => {
    if (installScaleTickCount()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
