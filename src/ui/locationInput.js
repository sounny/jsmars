/**
 * Desktop location field.
 * Enter coordinates to update the center of the view. Invalid text and a
 * latitude past +/-90 use the desktop input-error strings.
 */

export const LOCATION_INVALID = 'Input error: Provided coordinates are not valid';
export const LOCATION_LATITUDE = 'Input error: Latitude may not exceed +/-90';
export const LOCATION_TOOLTIP = 'Enter coordinates to update center of view.';
export const LOCATION_GO = 'Go';

/**
 * Wrap a longitude into (-180, 180].
 * @param {number} lng
 * @returns {number}
 */
function wrapLongitude(lng) {
  const turns = ((lng % 360) + 360) % 360;
  return turns > 180 ? turns - 360 : turns;
}

/**
 * @param {string} text
 * @returns {{ok:true, lat:number, lng:number}|{ok:false, empty?:boolean, error?:string}}
 */
export function parseLocationInput(text) {
  const raw = typeof text === 'string' ? text.trim() : '';
  if (!raw) return { ok: false, empty: true };
  const match = raw.match(/^(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?[\s,;]+(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?$/i);
  if (!match) return { ok: false, error: LOCATION_INVALID };

  let lat = parseFloat(match[1]);
  let lng = parseFloat(match[3]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, error: LOCATION_INVALID };
  if (match[2] && match[2].toUpperCase() === 'S') lat = -Math.abs(lat);
  if (match[2] && match[2].toUpperCase() === 'N') lat = Math.abs(lat);
  if (match[4] && match[4].toUpperCase() === 'W') lng = -Math.abs(lng);
  if (match[4] && match[4].toUpperCase() === 'E') lng = Math.abs(lng);
  if (Math.abs(lat) > 90) return { ok: false, error: LOCATION_LATITUDE };

  return { ok: true, lat, lng: wrapLongitude(lng) };
}

/**
 * @param {L.Map} map
 * @param {string} text
 * @returns {{ok:true, lat:number, lng:number}|{ok:false, empty?:boolean, error?:string}}
 */
export function applyLocationInput(map, text) {
  const parsed = parseLocationInput(text);
  if (!parsed.ok || !map || typeof map.setView !== 'function') return parsed;
  const zoom = typeof map.getZoom === 'function' ? map.getZoom() : 2;
  map.setView([parsed.lat, parsed.lng], zoom, { animate: false });
  return parsed;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installLocationInput(map) {
  if (!map || map._jsmarsLocationInput || typeof L === 'undefined' || !L.control || typeof document === 'undefined') return null;
  if (document.getElementById('location-input')) return null;

  const control = L.control({ position: 'topright' });
  let input;
  let status;

  function submit() {
    const parsed = applyLocationInput(map, input.value);
    if (parsed.empty) {
      status.textContent = '';
      return;
    }
    status.textContent = parsed.ok ? '' : parsed.error;
  }

  control.onAdd = function onAdd() {
    const wrap = L.DomUtil.create('div', 'leaflet-bar');
    wrap.id = 'location-entry';
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:4px;max-width:min(280px,calc(100vw - 24px));background:#0f172a;padding:4px;';
    L.DomEvent.disableClickPropagation(wrap);
    L.DomEvent.disableScrollPropagation(wrap);

    input = document.createElement('input');
    input.type = 'text';
    input.id = 'location-input';
    input.placeholder = 'lat, lon';
    input.title = LOCATION_TOOLTIP;
    input.setAttribute('aria-label', LOCATION_TOOLTIP);
    input.autocomplete = 'off';
    input.style.cssText = 'flex:1;min-width:120px;min-height:44px;padding:0 8px;border:0;background:#020617;color:#f8fafc;font:13px/1 system-ui,sans-serif;';

    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'location-go-btn';
    button.textContent = LOCATION_GO;
    button.title = LOCATION_TOOLTIP;
    button.setAttribute('aria-label', LOCATION_GO);
    button.style.cssText = 'min-width:44px;min-height:44px;padding:0 12px;border:0;background:#1e293b;color:#f8fafc;cursor:pointer;font:600 13px/1 system-ui,sans-serif;';

    status = document.createElement('div');
    status.id = 'location-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.style.cssText = 'flex:1 0 100%;min-height:1.2em;color:#fca5a5;font:12px/1.3 system-ui,sans-serif;';

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
    });
    button.addEventListener('click', (event) => {
      event.preventDefault();
      submit();
    });

    wrap.appendChild(input);
    wrap.appendChild(button);
    wrap.appendChild(status);
    return wrap;
  };

  control.addTo(map);
  map._jsmarsLocationInput = true;

  return {
    detach() {
      map.removeControl(control);
      delete map._jsmarsLocationInput;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleLocationInput() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installLocationInput(map);
  }, 0);
}
