/**
 * Desktop Minor Lines have their own spacing. The value must divide evenly into 90.
 * Fixed minor spacing keeps the current major/5 spacing until a spacing is chosen.
 * Adaptive zoom spacing continues to choose its own minor interval.
 */

import { GridLayer } from '../features/grid/GridLayer.js';

export const GRID_MINOR_SPACING_STORAGE_KEY = 'jsmars.gridMinorSpacing';
export const GRID_MINOR_SPACING_CHOICES = [1, 2, 3, 5, 6, 9, 10, 15];

/**
 * @param {unknown} value
 * @returns {number|null}
 */
export function normalizeGridMinorSpacing(value) {
  const spacing = Number(value);
  if (!Number.isFinite(spacing) || spacing <= 0) return null;
  if (Math.abs(90 / spacing - Math.round(90 / spacing)) > 1e-9) return null;
  if (!GRID_MINOR_SPACING_CHOICES.includes(spacing)) return null;
  return spacing;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {number|null}
 */
export function readGridMinorSpacing(storage) {
  if (!storage) return null;
  try {
    return normalizeGridMinorSpacing(storage.getItem(GRID_MINOR_SPACING_STORAGE_KEY));
  } catch (err) {
    return null;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} spacing
 * @returns {number|null}
 */
export function writeGridMinorSpacing(storage, spacing) {
  const next = normalizeGridMinorSpacing(spacing);
  if (storage && next != null) {
    try {
      storage.setItem(GRID_MINOR_SPACING_STORAGE_KEY, String(next));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

let currentSpacing = null;
let activeGrid = null;
let renderWrapped = false;

function applyStoredSpacing(grid) {
  if (!grid || grid.autoSpacing || currentSpacing == null) return;
  if (currentSpacing < grid.majorInterval) grid.minorInterval = currentSpacing;
}

function wrapRender() {
  if (renderWrapped) return;
  renderWrapped = true;
  const original = GridLayer.prototype.render;
  GridLayer.prototype.render = function renderWithMinorSpacing(...args) {
    activeGrid = this;
    applyStoredSpacing(this);
    return original.apply(this, args);
  };
}

function syncControl() {
  const row = document.querySelector('.grid-minor-spacing-row');
  const select = document.getElementById('grid-minor-spacing');
  const auto = document.getElementById('grid-auto-spacing');
  if (!row || !select || !auto) return;
  const fixed = !auto.checked;
  row.style.display = fixed ? 'flex' : 'none';
  if (!fixed || !activeGrid) return;
  const major = activeGrid.majorInterval;
  const choices = GRID_MINOR_SPACING_CHOICES.filter((spacing) => spacing < major);
  const shown = currentSpacing != null && currentSpacing < major
    ? currentSpacing
    : activeGrid.minorInterval;
  select.replaceChildren();
  choices.forEach((spacing) => {
    const option = document.createElement('option');
    option.value = String(spacing);
    option.textContent = `${spacing}°`;
    select.appendChild(option);
  });
  if (choices.includes(shown)) select.value = String(shown);
  else if (choices.length) select.value = String(choices[0]);
}

function ensureControl() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-minor-spacing')) {
    syncControl();
    return;
  }
  const row = document.createElement('label');
  row.className = 'grid-minor-spacing-row';
  row.style.display = 'none';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'space-between';
  row.style.gap = '8px';
  row.style.minHeight = '44px';
  row.style.color = '#94a3b8';
  row.style.fontSize = '13px';
  row.style.cursor = 'pointer';
  const text = document.createElement('span');
  text.textContent = 'Minor Spacing';
  const select = document.createElement('select');
  select.id = 'grid-minor-spacing';
  select.setAttribute('aria-label', 'Minor grid spacing');
  select.style.minHeight = '44px';
  select.style.minWidth = '72px';
  select.style.padding = '4px 8px';
  select.style.background = '#0f172a';
  select.style.color = '#fff';
  select.style.border = '1px solid #334155';
  select.addEventListener('change', () => {
    const next = writeGridMinorSpacing(window.localStorage, select.value);
    if (next == null || !activeGrid) return;
    currentSpacing = next;
    activeGrid.render();
    syncControl();
  });
  row.appendChild(text);
  row.appendChild(select);
  const fixedRow = document.getElementById('grid-fixed-spacing-row');
  if (fixedRow && fixedRow.parentNode === settings) fixedRow.after(row);
  else settings.appendChild(row);
  syncControl();
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridMinorSpacing() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !document.getElementById('grid-settings')) return false;
  installed = true;
  wrapRender();
  currentSpacing = readGridMinorSpacing(window.localStorage);
  ensureControl();
  const later = () => window.setTimeout(() => {
    ensureControl();
    if (activeGrid && currentSpacing != null && !activeGrid.autoSpacing) activeGrid.render();
  }, 0);
  document.getElementById('grid-auto-spacing')?.addEventListener('change', later);
  document.getElementById('grid-major-select')?.addEventListener('change', later);
  document.getElementById('grid-toggle-btn').addEventListener('click', () => window.setTimeout(ensureControl, 0));
  const observer = new MutationObserver(() => ensureControl());
  observer.observe(document.getElementById('grid-settings'), { childList: true });
  return true;
}

export function scheduleGridMinorSpacing() {
  let tries = 0;
  const tick = () => {
    if (installGridMinorSpacing()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
