/**
 * Desktop scale bar has a Ruler Length % control.
 * The ruler starts at 20% of the map width, matching the desktop default.
 * The chosen percent is stored in the browser and applied to the map scale bar.
 */

import { PlanetaryScaleBar } from './PlanetaryScaleBar.js';
import { BODIES } from '../util/geo.js';

export const SCALE_RULER_LENGTH_STORAGE_KEY = 'jsmars.scaleRulerLength';
export const DEFAULT_SCALE_RULER_LENGTH = 20;

/**
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeScaleRulerLength(value) {
  const percent = Number(value);
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) return DEFAULT_SCALE_RULER_LENGTH;
  return percent;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {number}
 */
export function readScaleRulerLength(storage) {
  if (!storage) return DEFAULT_SCALE_RULER_LENGTH;
  try {
    const raw = storage.getItem(SCALE_RULER_LENGTH_STORAGE_KEY);
    if (raw == null) return DEFAULT_SCALE_RULER_LENGTH;
    return normalizeScaleRulerLength(Number(raw));
  } catch (err) {
    return DEFAULT_SCALE_RULER_LENGTH;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {unknown} percent
 * @returns {number}
 */
export function writeScaleRulerLength(storage, percent) {
  const next = normalizeScaleRulerLength(percent);
  if (storage) {
    try {
      storage.setItem(SCALE_RULER_LENGTH_STORAGE_KEY, String(next));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

/**
 * Desktop ruler width is a percent of the view width.
 * @param {number} mapWidth
 * @param {number} percent
 * @returns {number}
 */
export function scaleRulerMaxWidth(mapWidth, percent) {
  const width = Number(mapWidth);
  const safeWidth = Number.isFinite(width) ? width : 0;
  return Math.max(20, Math.round((safeWidth - 2) * normalizeScaleRulerLength(percent) / 100));
}

let currentPercent = DEFAULT_SCALE_RULER_LENGTH;
let applying = false;

function scaleParts() {
  const control = document.querySelector('.planetary-scale-control');
  if (!control) return null;
  const bar = [...control.children].find((el) => el.style.height === '4px');
  const label = [...control.children].find((el) => el !== bar);
  if (!bar || !label) return null;
  return { bar, label };
}

function applyScaleRulerLength(percent) {
  if (applying) return;
  currentPercent = normalizeScaleRulerLength(percent);
  const parts = scaleParts();
  const jmars = window.jmars;
  if (!parts || !jmars || !jmars.map) return;
  const body = (jmars.currentBody || 'mars').toLowerCase();
  const maxWidth = scaleRulerMaxWidth(jmars.map.getSize().x, currentPercent);
  const metersPerPx = PlanetaryScaleBar.getMetersPerPixel(jmars.map.getCenter().lat, jmars.map.getZoom(), body);
  const friendly = PlanetaryScaleBar.getFriendlyDistance(metersPerPx * maxWidth);
  const pixelWidth = Math.max(Math.round(friendly.meters / metersPerPx), 20);
  const bodyDisplay = BODIES[body]?.name || (body.charAt(0).toUpperCase() + body.slice(1));
  const nextLabel = `${friendly.text} (${bodyDisplay})`;
  const nextWidth = `${pixelWidth}px`;
  if (parts.bar.style.width === nextWidth && parts.label.textContent === nextLabel) return;
  applying = true;
  parts.label.textContent = nextLabel;
  parts.bar.style.width = nextWidth;
  applying = false;
}

function ensureControl() {
  const host = document.getElementById('fixed-overlays');
  const card = host && host.querySelector('.titanium-card');
  if (!card || card.querySelector('#scale-ruler-length')) return;

  const row = document.createElement('div');
  row.className = 'scale-ruler-length-row';
  row.style.display = 'flex';
  row.style.flexDirection = 'column';
  row.style.gap = '4px';
  row.style.padding = '6px 0';

  const label = document.createElement('label');
  label.htmlFor = 'scale-ruler-length';
  label.style.display = 'flex';
  label.style.justifyContent = 'space-between';
  label.style.color = '#e2e8f0';
  label.style.fontSize = '13px';
  const title = document.createElement('span');
  title.textContent = 'Ruler Length %';
  const value = document.createElement('span');
  value.id = 'scale-ruler-length-value';
  value.textContent = String(currentPercent);
  label.appendChild(title);
  label.appendChild(value);

  const input = document.createElement('input');
  input.type = 'range';
  input.id = 'scale-ruler-length';
  input.min = '0';
  input.max = '100';
  input.step = '1';
  input.value = String(currentPercent);
  input.setAttribute('aria-label', 'Scale bar ruler length percent');
  input.style.width = '100%';
  input.style.minHeight = '44px';
  input.addEventListener('input', () => {
    const next = writeScaleRulerLength(window.localStorage, Number(input.value));
    input.value = String(next);
    value.textContent = String(next);
    applyScaleRulerLength(next);
  });

  row.appendChild(label);
  row.appendChild(input);
  card.appendChild(row);
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installScaleRulerLength() {
  if (installed) return true;
  if (!document.getElementById('fixed-overlays') || !document.querySelector('.planetary-scale-control')) return false;
  if (!window.jmars || !window.jmars.map) return false;
  installed = true;
  currentPercent = readScaleRulerLength(window.localStorage);
  ensureControl();
  applyScaleRulerLength(currentPercent);
  const later = () => window.setTimeout(() => applyScaleRulerLength(currentPercent), 0);
  window.jmars.map.on('moveend', later);
  window.jmars.map.on('zoomend', later);
  window.jmars.map.on('resize', later);
  const observer = new MutationObserver(() => {
    ensureControl();
    later();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  const parts = scaleParts();
  if (parts) observer.observe(parts.bar, { attributes: true, attributeFilter: ['style'] });
  return true;
}

export function scheduleScaleRulerLength() {
  let tries = 0;
  const tick = () => {
    if (installScaleRulerLength()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
