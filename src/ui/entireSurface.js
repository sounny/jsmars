/**
 * Desktop map menu "Resize to View Entire Surface".
 * The browser viewport stays put, so each meridian choice fits the full
 * latitude range and centers longitude on 0° or 180°.
 */

export const ENTIRE_SURFACE_LABEL = 'View Entire Surface';
export const ENTIRE_SURFACE_TITLE = 'Resize to View Entire Surface';
export const MERIDIAN_CENTERED = 'Meridian centered (-180 to 180)';
export const MERIDIAN_LEFT = 'Meridian on left (0 to 360)';

/**
 * @param {'centered'|'left'} mode
 * @returns {{south:number, west:number, north:number, east:number, lat:number, lng:number}|null}
 */
export function entireSurfaceTarget(mode) {
  if (mode !== 'centered' && mode !== 'left') return null;
  const west = mode === 'left' ? 0 : -180;
  return {
    south: -90,
    west,
    north: 90,
    east: west + 360,
    lat: 0,
    lng: mode === 'left' ? 180 : 0
  };
}

/**
 * Fit the whole surface at the chosen meridian.
 * @param {L.Map} map
 * @param {'centered'|'left'} mode
 * @returns {object|null}
 */
export function applyEntireSurface(map, mode) {
  const target = entireSurfaceTarget(mode);
  if (!target || !map || typeof map.setView !== 'function' || typeof map.getBoundsZoom !== 'function') return null;
  const bounds = L.latLngBounds([-90, -180], [90, 180]);
  const padding = L.point(12, 12);
  const fitted = map.getBoundsZoom(bounds, false, padding);
  const min = typeof map.getMinZoom === 'function' ? map.getMinZoom() : 0;
  const max = typeof map.getMaxZoom === 'function' ? map.getMaxZoom() : fitted;
  const zoom = Math.max(min, Math.min(max, fitted));
  map.setView([target.lat, target.lng], zoom, { animate: false });
  return { ...target, zoom };
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installEntireSurface(map) {
  if (!map || map._jsmarsEntireSurface || typeof map.getContainer !== 'function' || typeof L === 'undefined' || !L.control) return null;

  const menu = document.createElement('div');
  menu.id = 'entire-surface-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', ENTIRE_SURFACE_TITLE);
  menu.style.cssText = 'display:none;position:absolute;z-index:1200;right:0;top:46px;min-width:240px;background:#1e293b;border:1px solid #475569;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.45);';

  function addItem(id, mode, text) {
    const item = document.createElement('button');
    item.type = 'button';
    item.id = id;
    item.dataset.mode = mode;
    item.setAttribute('role', 'menuitem');
    item.textContent = text;
    item.style.cssText = 'display:block;width:100%;min-height:44px;text-align:left;padding:8px 12px;background:transparent;color:#f8fafc;border:0;cursor:pointer;font:13px/1.2 system-ui,sans-serif;';
    item.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      applyEntireSurface(map, mode);
      hide();
    });
    menu.appendChild(item);
  }

  addItem('entire-surface-centered', 'centered', MERIDIAN_CENTERED);
  addItem('entire-surface-left', 'left', MERIDIAN_LEFT);

  function hide() {
    menu.hidden = true;
    menu.style.display = 'none';
    button.setAttribute('aria-expanded', 'false');
  }

  function toggle() {
    const open = menu.hidden;
    menu.hidden = !open;
    menu.style.display = open ? 'block' : 'none';
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  const control = L.control({ position: 'topright' });
  let button;
  control.onAdd = function onAdd() {
    const wrap = L.DomUtil.create('div', 'leaflet-bar');
    wrap.style.position = 'relative';
    L.DomEvent.disableClickPropagation(wrap);
    L.DomEvent.disableScrollPropagation(wrap);
    button = document.createElement('button');
    button.type = 'button';
    button.id = 'entire-surface-btn';
    button.textContent = ENTIRE_SURFACE_LABEL;
    button.title = ENTIRE_SURFACE_TITLE;
    button.setAttribute('aria-label', ENTIRE_SURFACE_LABEL);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-haspopup', 'menu');
    button.style.cssText = 'display:block;min-width:44px;min-height:44px;padding:0 10px;border:0;background:#0f172a;color:#f8fafc;cursor:pointer;font:600 12px/1.2 system-ui,sans-serif;';
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggle();
    });
    wrap.appendChild(button);
    wrap.appendChild(menu);
    return wrap;
  };

  function onKeyDown(event) {
    if (event.key === 'Escape' && !menu.hidden) hide();
  }

  control.addTo(map);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsEntireSurface = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      map.removeControl(control);
      delete map._jsmarsEntireSurface;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleEntireSurface() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installEntireSurface(map);
  }, 0);
}
