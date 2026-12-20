/**
 * Desktop Lat/Lon Grid can draw on the panner.
 * Visible on Panner starts on. Labels stay off, matching the desktop default.
 */

import { jmarsState } from '../jmars-state.js';
import { EVENTS } from '../constants.js';
import { JMARS_CONFIG } from '../jmars-config.js';

export const GRID_PANNER_STORAGE_KEY = 'jsmars.gridPannerVisible';

/**
 * @param {Storage|null|undefined} storage
 * @returns {boolean}
 */
export function readGridPannerVisible(storage) {
  if (!storage) return true;
  try {
    const raw = storage.getItem(GRID_PANNER_STORAGE_KEY);
    if (raw == null) return true;
    return raw !== '0';
  } catch (err) {
    return true;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {boolean} visible
 * @returns {boolean}
 */
export function writeGridPannerVisible(storage, visible) {
  const next = Boolean(visible);
  if (storage) {
    try {
      storage.setItem(GRID_PANNER_STORAGE_KEY, next ? '1' : '0');
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

/**
 * Major-line spacing used by the main Lat/Lon Grid.
 * @param {number} zoom
 * @param {boolean} autoSpacing
 * @param {number} majorInterval
 * @returns {number}
 */
export function pannerGridSpacing(zoom, autoSpacing, majorInterval) {
  if (!autoSpacing && Number.isFinite(Number(majorInterval)) && Number(majorInterval) > 0) {
    return Number(majorInterval);
  }
  const level = Number(zoom);
  if (level <= 2) return 30;
  if (level <= 4) return 15;
  if (level <= 6) return 5;
  if (level <= 8) return 1;
  if (level <= 10) return 0.5;
  if (level <= 12) return 0.1;
  return 0.05;
}

/**
 * Major parallels and meridians for the panner, in degrees.
 * @param {number} spacing
 * @returns {{lats: number[], lons: number[]}}
 */
export function pannerGridLines(spacing) {
  const step = Number(spacing);
  const lats = [];
  const lons = [];
  if (!Number.isFinite(step) || step <= 0) return { lats, lons };
  for (let lat = -90 + step; lat < 90 - 1e-6; lat += step) {
    lats.push(Number(lat.toFixed(6)));
  }
  for (let lon = -180; lon < 180 - 1e-6; lon += step) {
    lons.push(Number(lon.toFixed(6)));
  }
  return { lats, lons };
}

function bodyCenter() {
  const key = String(jmarsState.get('body') || 'mars').toLowerCase();
  const body = JMARS_CONFIG.bodies[key] || JMARS_CONFIG.bodies.mars;
  const center = body && body.center ? body.center : [0, 0];
  return { lat: Number(center[0]) || 0, lng: Number(center[1]) || 0 };
}

function gridIsActive() {
  const button = document.getElementById('grid-toggle-btn');
  if (!button) return false;
  return button.classList.contains('active') || /Hide Lat\/Lon Grid/.test(button.textContent || '');
}

function readGridSettings() {
  const auto = document.getElementById('grid-auto-spacing');
  const major = document.getElementById('grid-major-select');
  const zoom = window.jmars && window.jmars.map ? window.jmars.map.getZoom() : 2;
  return {
    spacing: pannerGridSpacing(zoom, !auto || auto.checked, major ? Number(major.value) : 10)
  };
}

function project(lat, lng, size, center) {
  const crs = window.L && window.L.CRS && window.L.CRS.EPSG4326;
  if (!crs) return null;
  const point = crs.latLngToPoint([lat, lng], 0);
  const origin = crs.latLngToPoint([center.lat, center.lng], 0);
  return {
    x: point.x - origin.x + size.x / 2,
    y: point.y - origin.y + size.y / 2
  };
}

function ensureOverlay(panner) {
  let svg = panner.querySelector('#grid-panner-overlay');
  if (svg) return svg;
  svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = 'grid-panner-overlay';
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.style.left = '0';
  svg.style.top = '0';
  svg.style.width = '100%';
  svg.style.height = '100%';
  svg.style.pointerEvents = 'none';
  svg.style.zIndex = '450';
  panner.appendChild(svg);
  return svg;
}

function ensureCheckbox() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-panner-visible')) return;
  const label = document.createElement('label');
  label.className = 'grid-panner-toggle';
  label.style.display = 'flex';
  label.style.alignItems = 'center';
  label.style.gap = '8px';
  label.style.minHeight = '44px';
  label.style.color = '#94a3b8';
  label.style.fontSize = '13px';
  label.style.cursor = 'pointer';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = 'grid-panner-visible';
  input.checked = readGridPannerVisible(window.localStorage);
  input.style.width = '18px';
  input.style.height = '18px';
  const text = document.createElement('span');
  text.textContent = 'Visible on Panner';
  label.appendChild(input);
  label.appendChild(text);
  settings.appendChild(label);
  input.addEventListener('change', () => {
    writeGridPannerVisible(window.localStorage, input.checked);
    renderPannerGrid();
  });
}

function renderPannerGrid() {
  const panner = document.getElementById('jmars-panner');
  if (!panner) return;
  const svg = ensureOverlay(panner);
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const checkbox = document.getElementById('grid-panner-visible');
  const visible = checkbox ? checkbox.checked : readGridPannerVisible(window.localStorage);
  const show = visible && gridIsActive() && panner.classList.contains('visible');
  svg.style.display = show ? 'block' : 'none';
  if (!show) return;

  const size = { x: panner.clientWidth, y: panner.clientHeight };
  if (!size.x || !size.y) return;
  svg.setAttribute('viewBox', `0 0 ${size.x} ${size.y}`);
  const center = bodyCenter();
  const lines = pannerGridLines(readGridSettings().spacing);

  const addLine = (x1, y1, x2, y2, prime) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(x1));
    line.setAttribute('y1', String(y1));
    line.setAttribute('x2', String(x2));
    line.setAttribute('y2', String(y2));
    line.setAttribute('stroke', '#38bdf8');
    line.setAttribute('stroke-width', prime ? '2' : '1.2');
    line.setAttribute('stroke-opacity', prime ? '0.9' : '0.7');
    svg.appendChild(line);
  };

  lines.lats.forEach((lat) => {
    const left = project(lat, center.lng - 180, size, center);
    const right = project(lat, center.lng + 180, size, center);
    if (!left || !right) return;
    addLine(0, left.y, size.x, right.y, Math.abs(lat) < 1e-6);
  });
  if (!lines.lats.some((lat) => Math.abs(lat) < 1e-6)) {
    const equator = project(0, center.lng, size, center);
    if (equator) addLine(0, equator.y, size.x, equator.y, true);
  }
  lines.lons.forEach((lon) => {
    const top = project(85, lon, size, center);
    const bottom = project(-85, lon, size, center);
    if (!top || !bottom) return;
    addLine(top.x, 0, bottom.x, size.y, Math.abs(lon) < 1e-6);
  });
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridPanner() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !document.getElementById('jmars-panner') || !window.L) {
    return false;
  }
  installed = true;
  ensureCheckbox();
  const redraw = () => {
    ensureCheckbox();
    renderPannerGrid();
  };
  document.getElementById('grid-toggle-btn').addEventListener('click', () => window.setTimeout(redraw, 0));
  document.getElementById('grid-panel-container')?.addEventListener('change', redraw);
  jmarsState.on('overlays-changed', () => window.setTimeout(redraw, 0));
  document.addEventListener(EVENTS.BODY_CHANGED, () => window.setTimeout(redraw, 0));
  window.jmars?.map?.on('zoomend', redraw);
  const panner = document.getElementById('jmars-panner');
  const observer = new MutationObserver(redraw);
  observer.observe(panner, { attributes: true, attributeFilter: ['class'] });
  redraw();
  return true;
}

export function scheduleGridPanner() {
  let tries = 0;
  const tick = () => {
    if (installGridPanner()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
