/**
 * Desktop Options → Longitude System.
 * Leaflet longitudes are east-positive. The desktop formatter expects a
 * west-positive longitude, then converts it into one of the four ranges.
 */

export const LON_SYSTEM_LABEL = 'Longitude System';
export const LON_SYSTEM_STORAGE_KEY = 'jsmars.lonSystem';
export const LON_SYSTEMS = [
  { id: 'east360', label: 'Positive East 0 to 360', suffix: 'E' },
  { id: 'east180', label: 'Positive East -180 to 180', suffix: 'E' },
  { id: 'west360', label: 'Positive West 0 to 360', suffix: 'W' },
  { id: 'west180', label: 'Positive West -180 to 180', suffix: 'W' }
];

/**
 * @param {number} degrees
 * @returns {number}
 */
function wrap0360(degrees) {
  const wrapped = Number(degrees) % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

/**
 * @param {number} eastLng Leaflet east longitude
 * @param {string} systemId
 * @returns {string}
 */
export function formatLongitudeSystem(eastLng, systemId) {
  const system = LON_SYSTEMS.find((item) => item.id === systemId);
  if (!system || !Number.isFinite(Number(eastLng))) return '';
  const west = (360 - wrap0360(eastLng)) % 360;
  let value;
  if (systemId === 'east360') {
    value = (360 - (west % 360)) % 360;
  } else if (systemId === 'east180') {
    const east = (360 - (west % 360)) % 360;
    value = ((east + 180) % 360) - 180;
  } else if (systemId === 'west180') {
    value = ((west + 180) % 360) - 180;
  } else {
    value = west;
  }
  let text = value.toFixed(3);
  if (text === '-0.000') text = '0.000';
  return `${text}° ${system.suffix}`;
}

/**
 * @param {string} systemId
 * @returns {string}
 */
export function normalizeLongitudeSystem(systemId) {
  return LON_SYSTEMS.some((item) => item.id === systemId) ? systemId : 'east360';
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installLongitudeSystem(map) {
  if (!map || map._jsmarsLongitudeSystem || typeof document === 'undefined') return null;
  const host = document.querySelector('.map-options-container');
  if (!host || document.getElementById('lon-system')) return null;

  const wrap = document.createElement('div');
  wrap.id = 'lon-system';
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:6px;padding:8px;';

  const label = document.createElement('label');
  label.htmlFor = 'lon-system-select';
  label.textContent = LON_SYSTEM_LABEL;
  label.style.cssText = 'font:600 13px/1.3 system-ui,sans-serif;color:#e2e8f0;';

  const select = document.createElement('select');
  select.id = 'lon-system-select';
  select.title = LON_SYSTEM_LABEL;
  select.setAttribute('aria-label', LON_SYSTEM_LABEL);
  select.style.cssText = 'min-width:44px;min-height:44px;padding:0 8px;border:1px solid #334155;border-radius:4px;background:#0f172a;color:#e2e8f0;font:13px/1 system-ui,sans-serif;';

  for (const system of LON_SYSTEMS) {
    const option = document.createElement('option');
    option.value = system.id;
    option.textContent = system.label;
    select.appendChild(option);
  }

  let stored = 'east360';
  try {
    stored = normalizeLongitudeSystem(localStorage.getItem(LON_SYSTEM_STORAGE_KEY));
  } catch {
    stored = 'east360';
  }
  select.value = stored;

  const readout = document.createElement('div');
  readout.id = 'lon-system-readout';
  readout.setAttribute('role', 'status');
  readout.setAttribute('aria-live', 'polite');
  readout.style.cssText = 'min-height:1.2em;font:600 13px/1.4 ui-monospace,monospace;color:#f8fafc;';

  function update() {
    const center = typeof map.getCenter === 'function' ? map.getCenter() : null;
    readout.textContent = formatLongitudeSystem(center?.lng, select.value);
  }

  select.addEventListener('change', () => {
    try {
      localStorage.setItem(LON_SYSTEM_STORAGE_KEY, select.value);
    } catch {
      /* private mode can reject storage; the readout still updates */
    }
    update();
  });

  function onMove() {
    update();
  }

  wrap.append(label, select, readout);
  host.insertBefore(wrap, host.firstChild);
  map.on('move', onMove);
  map.on('moveend', onMove);
  update();
  map._jsmarsLongitudeSystem = true;

  return {
    detach() {
      map.off('move', onMove);
      map.off('moveend', onMove);
      wrap.remove();
      delete map._jsmarsLongitudeSystem;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleLongitudeSystem() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installLongitudeSystem(map);
  }, 0);
}
