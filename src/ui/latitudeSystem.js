/**
 * Desktop Options → Latitude System.
 * Ocentric shows the map latitude unchanged. Ographic converts it with the
 * same planetocentric-to-planetographic formula used elsewhere in JSMARS.
 */

import { toGraphic } from '../util/geo.js';

export const LAT_SYSTEM_LABEL = 'Latitude System';
export const LAT_SYSTEM_STORAGE_KEY = 'jsmars.latSystem';
export const LAT_SYSTEMS = [
  { id: 'ocentric', label: 'Ocentric' },
  { id: 'ographic', label: 'Ographic' }
];

/**
 * @param {number} lat Planetocentric latitude in degrees
 * @param {string} systemId
 * @param {string} [body='mars']
 * @returns {string}
 */
export function formatLatitudeSystem(lat, systemId, body = 'mars') {
  const system = LAT_SYSTEMS.find((item) => item.id === systemId);
  if (!system || !Number.isFinite(Number(lat))) return '';
  let value = Math.max(-90, Math.min(90, Number(lat)));
  if (systemId === 'ographic' && Math.abs(value) < 90) {
    value = toGraphic(value, body);
  }
  let text = value.toFixed(3);
  if (text === '-0.000') text = '0.000';
  return `${text}°`;
}

/**
 * @param {string} systemId
 * @returns {string}
 */
export function normalizeLatitudeSystem(systemId) {
  return LAT_SYSTEMS.some((item) => item.id === systemId) ? systemId : 'ocentric';
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installLatitudeSystem(map) {
  if (!map || map._jsmarsLatitudeSystem || typeof document === 'undefined') return null;
  const host = document.querySelector('.map-options-container');
  if (!host || document.getElementById('lat-system')) return null;

  const wrap = document.createElement('div');
  wrap.id = 'lat-system';
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:6px;padding:8px;';

  const label = document.createElement('label');
  label.htmlFor = 'lat-system-select';
  label.textContent = LAT_SYSTEM_LABEL;
  label.style.cssText = 'font:600 13px/1.3 system-ui,sans-serif;color:#e2e8f0;';

  const select = document.createElement('select');
  select.id = 'lat-system-select';
  select.title = LAT_SYSTEM_LABEL;
  select.setAttribute('aria-label', LAT_SYSTEM_LABEL);
  select.style.cssText = 'min-width:44px;min-height:44px;padding:0 8px;border:1px solid #334155;border-radius:4px;background:#0f172a;color:#e2e8f0;font:13px/1 system-ui,sans-serif;';

  for (const system of LAT_SYSTEMS) {
    const option = document.createElement('option');
    option.value = system.id;
    option.textContent = system.label;
    select.appendChild(option);
  }

  let stored = 'ocentric';
  try {
    stored = normalizeLatitudeSystem(localStorage.getItem(LAT_SYSTEM_STORAGE_KEY));
  } catch {
    stored = 'ocentric';
  }
  select.value = stored;

  const readout = document.createElement('div');
  readout.id = 'lat-system-readout';
  readout.setAttribute('role', 'status');
  readout.setAttribute('aria-live', 'polite');
  readout.style.cssText = 'min-height:1.2em;font:600 13px/1.4 ui-monospace,monospace;color:#f8fafc;';

  function currentBody() {
    return globalThis.window?.jmars?.currentBody || 'mars';
  }

  function update() {
    const center = typeof map.getCenter === 'function' ? map.getCenter() : null;
    readout.textContent = formatLatitudeSystem(center?.lat, select.value, currentBody());
  }

  select.addEventListener('change', () => {
    try {
      localStorage.setItem(LAT_SYSTEM_STORAGE_KEY, select.value);
    } catch {
      /* private mode can reject storage; the readout still updates */
    }
    update();
  });

  function onMove() {
    update();
  }

  function onBodyChanged() {
    update();
  }

  wrap.append(label, select, readout);
  host.insertBefore(wrap, host.firstChild);
  map.on('move', onMove);
  map.on('moveend', onMove);
  document.addEventListener('jmars:body-changed', onBodyChanged);
  update();
  map._jsmarsLatitudeSystem = true;

  return {
    detach() {
      map.off('move', onMove);
      map.off('moveend', onMove);
      document.removeEventListener('jmars:body-changed', onBodyChanged);
      wrap.remove();
      delete map._jsmarsLatitudeSystem;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleLatitudeSystem() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installLatitudeSystem(map);
  }, 0);
}
