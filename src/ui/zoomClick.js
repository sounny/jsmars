/**
 * Desktop Zoom In and Zoom Out tools.
 * A click recenters on that point and steps the zoom by one doubling
 * of pixels per degree. At the zoom limit the view still recenters.
 * Tooltips match the desktop toolbar: Ctrl+Shift-I and Ctrl+Shift-O.
 */

export const ZOOM_IN_TITLE = 'Zoom In   Ctrl+\u21E7-I';
export const ZOOM_OUT_TITLE = 'Zoom Out   Ctrl+\u21E7-O';

/**
 * @param {{lat:number, lng:number}|null} latlng
 * @param {number} zoom
 * @param {'in'|'out'} direction
 * @param {{min?:number, max?:number}} [limits]
 * @returns {{lat:number, lng:number, zoom:number}|null}
 */
export function zoomClickTarget(latlng, zoom, direction, limits = {}) {
  const lat = Number(latlng?.lat);
  const lng = Number(latlng?.lng);
  const current = Number(zoom);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(current)) return null;
  if (direction !== 'in' && direction !== 'out') return null;

  const min = Number.isFinite(Number(limits.min)) ? Number(limits.min) : 0;
  const max = Number.isFinite(Number(limits.max)) ? Number(limits.max) : 18;
  const step = direction === 'in' ? 1 : -1;
  const nextZoom = Math.max(min, Math.min(max, current + step));

  return {
    lat: Math.max(-90, Math.min(90, lat)),
    lng,
    zoom: nextZoom
  };
}

/**
 * @param {KeyboardEvent} event
 * @returns {'in'|'out'|null}
 */
export function zoomClickShortcut(event) {
  if (!event || event.altKey) return null;
  if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) return null;
  const key = String(event.key || '').toLowerCase();
  if (key === 'i') return 'in';
  if (key === 'o') return 'out';
  return null;
}

function buttonStyle(active) {
  return [
    'display:block',
    'min-width:44px',
    'min-height:44px',
    'padding:0 8px',
    'border:0',
    'cursor:pointer',
    'font:12px/1.2 sans-serif',
    'color:#f8fafc',
    active ? 'background:#0284c7' : 'background:#0f172a'
  ].join(';');
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installZoomClick(map) {
  if (!map || typeof map.getContainer !== 'function' || typeof L === 'undefined' || !L.control) return null;
  if (map._jsmarsZoomClick) return null;

  let mode = null;
  const container = map.getContainer();
  const control = L.control({ position: 'topright' });
  let inBtn;
  let outBtn;

  function paint() {
    if (!inBtn || !outBtn) return;
    inBtn.setAttribute('aria-pressed', mode === 'in' ? 'true' : 'false');
    outBtn.setAttribute('aria-pressed', mode === 'out' ? 'true' : 'false');
    inBtn.style.cssText = buttonStyle(mode === 'in');
    outBtn.style.cssText = buttonStyle(mode === 'out');
    container.style.cursor = mode === 'in' ? 'zoom-in' : mode === 'out' ? 'zoom-out' : '';
  }

  function setMode(next) {
    mode = mode === next ? null : next;
    paint();
  }

  control.onAdd = function onAdd() {
    const wrap = L.DomUtil.create('div', 'leaflet-bar zoom-click-control');
    L.DomEvent.disableClickPropagation(wrap);
    L.DomEvent.disableScrollPropagation(wrap);

    inBtn = document.createElement('button');
    inBtn.type = 'button';
    inBtn.id = 'zoom-click-in-btn';
    inBtn.textContent = 'Zoom In';
    inBtn.title = ZOOM_IN_TITLE;
    inBtn.setAttribute('aria-label', 'Zoom In');

    outBtn = document.createElement('button');
    outBtn.type = 'button';
    outBtn.id = 'zoom-click-out-btn';
    outBtn.textContent = 'Zoom Out';
    outBtn.title = ZOOM_OUT_TITLE;
    outBtn.setAttribute('aria-label', 'Zoom Out');

    wrap.appendChild(inBtn);
    wrap.appendChild(outBtn);
    inBtn.addEventListener('click', () => setMode('in'));
    outBtn.addEventListener('click', () => setMode('out'));
    paint();
    return wrap;
  };

  control.addTo(map);

  function onMapClick(event) {
    if (!mode) return;
    const target = event.target;
    if (target && typeof target.closest === 'function' && target.closest('.leaflet-control, button, a, input, textarea, select')) {
      return;
    }
    const latlng = map.mouseEventToLatLng(event);
    const next = zoomClickTarget(latlng, map.getZoom(), mode, {
      min: map.getMinZoom(),
      max: map.getMaxZoom()
    });
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    map.setView([next.lat, next.lng], next.zoom, { animate: false });
  }

  function onKeyDown(event) {
    const direction = zoomClickShortcut(event);
    if (!direction) return;
    const tag = event.target?.tagName ? event.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) return;
    event.preventDefault();
    setMode(direction);
  }

  container.addEventListener('click', onMapClick, true);
  document.addEventListener('keydown', onKeyDown, true);
  map._jsmarsZoomClick = true;

  return {
    detach() {
      container.removeEventListener('click', onMapClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
      map.removeControl(control);
      container.style.cursor = '';
      map._jsmarsZoomClick = false;
    }
  };
}
