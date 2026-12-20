/**
 * Desktop Minor Lines can show coordinate labels on the main map.
 * Minor labels start off. Turning them on draws labels on the minor
 * lat/lon lines while the Lat/Lon Grid is shown.
 */

import { normalizeLon } from '../util/geo.js';

export const GRID_MINOR_LABEL_STORAGE_KEY = 'jsmars.gridMinorLabels';

/**
 * @param {Storage|null|undefined} storage
 * @returns {boolean}
 */
export function readGridMinorLabels(storage) {
  if (!storage) return false;
  try {
    return storage.getItem(GRID_MINOR_LABEL_STORAGE_KEY) === '1';
  } catch (err) {
    return false;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {boolean} visible
 * @returns {boolean}
 */
export function writeGridMinorLabels(storage, visible) {
  const next = Boolean(visible);
  if (storage) {
    try {
      storage.setItem(GRID_MINOR_LABEL_STORAGE_KEY, next ? '1' : '0');
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

/**
 * @param {{enabled?: boolean, gridActive?: boolean, showMinor?: boolean}} state
 * @returns {boolean}
 */
export function gridMinorLabelsDesired(state) {
  return Boolean(state && state.enabled && state.gridActive && state.showMinor);
}

let enabled = false;
let layer = null;
let drawing = false;

function clearMinorLabels() {
  if (layer) layer.clearLayers();
}

function gridIsActive() {
  const button = document.getElementById('grid-toggle-btn');
  if (!button) return false;
  return button.classList.contains('active') || /Hide Lat\/Lon Grid/.test(button.textContent || '');
}

function adaptiveSpacing(zoom) {
  if (zoom <= 2) return { major: 30, minor: 10 };
  if (zoom <= 4) return { major: 15, minor: 5 };
  if (zoom <= 6) return { major: 5, minor: 1 };
  if (zoom <= 8) return { major: 1, minor: 0.2 };
  if (zoom <= 10) return { major: 0.5, minor: 0.1 };
  if (zoom <= 12) return { major: 0.1, minor: 0.02 };
  return { major: 0.05, minor: 0.01 };
}

function precisionFor(major) {
  if (major < 0.1) return 3;
  if (major < 1) return 2;
  if (major < 5) return 1;
  return 0;
}

function formatLat(latDeg, digits) {
  const dir = latDeg >= 0 ? 'N' : 'S';
  return `${Math.abs(latDeg).toFixed(digits)}\u00b0${dir}`;
}

function formatLon(lonDeg, digits, lonFormat) {
  if (lonFormat === 'east360') {
    return `${normalizeLon(lonDeg).toFixed(digits)}\u00b0E`;
  }
  if (lonFormat === 'west360') {
    let west = 360 - normalizeLon(lonDeg);
    if (west >= 360) west -= 360;
    return `${west.toFixed(digits)}\u00b0W`;
  }
  const dir = lonDeg >= 0 ? 'E' : 'W';
  return `${Math.abs(lonDeg).toFixed(digits)}\u00b0${dir}`;
}

function drawMinorLabels() {
  if (drawing) return;
  const map = window.jmars && window.jmars.map;
  if (!map || typeof L === 'undefined') return;
  const minorBox = document.getElementById('grid-show-minor');
  const desired = gridMinorLabelsDesired({
    enabled,
    gridActive: gridIsActive(),
    showMinor: minorBox ? minorBox.checked : true
  });
  if (!desired) {
    clearMinorLabels();
    return;
  }
  drawing = true;
  if (!layer) layer = L.layerGroup().addTo(map);
  layer.clearLayers();

  const auto = document.getElementById('grid-auto-spacing');
  const majorSelect = document.getElementById('grid-major-select');
  const lonSelect = document.getElementById('grid-lon-format');
  const major = majorSelect ? Number(majorSelect.value) : 10;
  const spacing = !auto || auto.checked ? adaptiveSpacing(map.getZoom()) : {
    major,
    minor: Math.max(major / 5, 0.2)
  };
  const digits = precisionFor(spacing.major);
  const lonFormat = lonSelect ? lonSelect.value : 'east360';
  const bounds = map.getBounds();
  const minLat = Math.max(bounds.getSouth(), -88);
  const maxLat = Math.min(bounds.getNorth(), 88);
  const minLon = bounds.getWest();
  const maxLon = bounds.getEast();
  const color = '#0284c7';
  let count = 0;
  const limit = 80;

  const addLabel = (lat, lon, text, className) => {
    if (count >= limit) return;
    const icon = L.divIcon({
      className,
      html: `<span style="font-size:9px; color:${color}; font-weight:bold; background:rgba(0,0,0,0.55); padding:1px 3px; border-radius:2px;">${text}</span>`,
      iconSize: [56, 14],
      iconAnchor: className === 'grid-minor-lat-label' ? [0, 7] : [28, 0]
    });
    layer.addLayer(L.marker([lat, lon], { icon, interactive: false }));
    count += 1;
  };

  if (spacing.minor < spacing.major) {
    const startLat = Math.floor(minLat / spacing.minor) * spacing.minor;
    for (let lat = startLat; lat <= maxLat && count < limit; lat += spacing.minor) {
      if (Math.abs(lat % spacing.major) > 1e-4) {
        addLabel(lat, minLon + (maxLon - minLon) * 0.08, formatLat(lat, digits), 'grid-minor-lat-label');
      }
    }
    const startLon = Math.floor(minLon / spacing.minor) * spacing.minor;
    for (let lon = startLon; lon <= maxLon && count < limit; lon += spacing.minor) {
      if (Math.abs(lon % spacing.major) > 1e-4) {
        addLabel(minLat + (maxLat - minLat) * 0.08, lon, formatLon(lon, digits, lonFormat), 'grid-minor-lon-label');
      }
    }
  }
  drawing = false;
}

function ensureCheckbox() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-minor-labels')) return;
  const label = document.createElement('label');
  label.className = 'grid-minor-labels-toggle';
  label.style.display = 'flex';
  label.style.alignItems = 'center';
  label.style.gap = '8px';
  label.style.minHeight = '44px';
  label.style.color = '#94a3b8';
  label.style.fontSize = '13px';
  label.style.cursor = 'pointer';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = 'grid-minor-labels';
  input.checked = enabled;
  input.style.width = '18px';
  input.style.height = '18px';
  const text = document.createElement('span');
  text.textContent = 'Show Minor Labels';
  label.appendChild(input);
  label.appendChild(text);
  settings.appendChild(label);
  input.addEventListener('change', () => {
    enabled = writeGridMinorLabels(window.localStorage, input.checked);
    drawMinorLabels();
  });
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridMinorLabels() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !window.jmars || !window.jmars.map) return false;
  installed = true;
  enabled = readGridMinorLabels(window.localStorage);
  ensureCheckbox();
  drawMinorLabels();
  const later = () => window.setTimeout(drawMinorLabels, 0);
  document.getElementById('grid-toggle-btn').addEventListener('click', later);
  document.getElementById('grid-show-minor')?.addEventListener('change', later);
  document.getElementById('grid-auto-spacing')?.addEventListener('change', later);
  document.getElementById('grid-major-select')?.addEventListener('change', later);
  document.getElementById('grid-lon-format')?.addEventListener('change', later);
  window.jmars.map.on('moveend', later);
  window.jmars.map.on('zoomend', later);
  const observer = new MutationObserver(() => {
    ensureCheckbox();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return true;
}

export function scheduleGridMinorLabels() {
  let tries = 0;
  const tick = () => {
    if (installGridMinorLabels()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
