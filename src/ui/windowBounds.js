/**
 * Desktop View → Copy Window Bounds to Clipboard.
 * The copied line is north south east west, the same order as the
 * desktop spatial window (max Y, min Y, max X, min X).
 */

export const WINDOW_BOUNDS_LABEL = 'Copy Window Bounds';
export const WINDOW_BOUNDS_COPIED = 'Copied window bounds';

/**
 * @param {number} value
 * @returns {string}
 */
export function formatWindowBound(value) {
  if (!Number.isFinite(value)) return 'NaN';
  const text = String(value);
  return text === '-0' ? '0' : text;
}

/**
 * @param {number} north
 * @param {number} south
 * @param {number} east
 * @param {number} west
 * @returns {string}
 */
export function formatWindowBounds(north, south, east, west) {
  return [north, south, east, west].map(formatWindowBound).join(' ');
}

function copyWithTextarea(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

/**
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export function copyText(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true, () => copyWithTextarea(text));
  }
  return Promise.resolve(copyWithTextarea(text));
}

/**
 * @param {L.Map} map
 * @returns {string}
 */
export function boundsFromMap(map) {
  const bounds = map.getBounds();
  return formatWindowBounds(bounds.getNorth(), bounds.getSouth(), bounds.getEast(), bounds.getWest());
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installWindowBounds(map) {
  if (!map || map._jsmarsWindowBounds || typeof document === 'undefined') return null;
  if (typeof L === 'undefined' || !L.control || typeof map.getContainer !== 'function') return null;

  if (!document.getElementById('jmars-window-bounds-style')) {
    const style = document.createElement('style');
    style.id = 'jmars-window-bounds-style';
    style.textContent = [
      '#window-bounds-btn{display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;border:0;background:#fff;color:#333;font:600 12px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;}',
      '#window-bounds-btn:focus-visible{outline:2px solid #38bdf8;outline-offset:2px;}',
      '#window-bounds-status{display:block;min-height:44px;padding:8px 10px;background:#0f172a;color:#e2e8f0;font:600 12px/1.3 system-ui,sans-serif;}',
      '#window-bounds-status[hidden]{display:none !important;}'
    ].join('');
    document.head.appendChild(style);
  }

  const control = L.control({ position: 'topright' });
  let button;
  let status;
  let hideTimer = 0;

  function showStatus(message) {
    if (!status) return;
    status.textContent = message;
    status.hidden = false;
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      status.hidden = true;
    }, 2500);
  }

  control.onAdd = function onAdd() {
    const wrap = L.DomUtil.create('div', 'leaflet-bar');
    L.DomEvent.disableClickPropagation(wrap);
    L.DomEvent.disableScrollPropagation(wrap);

    button = document.createElement('button');
    button.type = 'button';
    button.id = 'window-bounds-btn';
    button.textContent = 'Bounds';
    button.title = WINDOW_BOUNDS_LABEL;
    button.setAttribute('aria-label', WINDOW_BOUNDS_LABEL);

    status = document.createElement('div');
    status.id = 'window-bounds-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.hidden = true;

    button.addEventListener('click', () => {
      const text = boundsFromMap(map);
      copyText(text).then((ok) => {
        showStatus(ok ? WINDOW_BOUNDS_COPIED : 'Could not copy window bounds');
      });
    });

    wrap.append(button, status);
    return wrap;
  };

  control.addTo(map);
  map._jsmarsWindowBounds = true;

  return {
    detach() {
      window.clearTimeout(hideTimer);
      map.removeControl(control);
      delete map._jsmarsWindowBounds;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleWindowBounds() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installWindowBounds(map);
  }, 0);
}
