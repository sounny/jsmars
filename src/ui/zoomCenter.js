/**
 * Desktop map menu "Zoom & Center".
 * A right-click lists pixels-per-degree steps. Choosing one recenters on
 * that point and sets the zoom to that step.
 */

export const ZOOM_CENTER_LABEL = 'Zoom & Center';

/**
 * Leaflet zoom for a desktop pixels-per-degree step.
 * EPSG:4326 uses 256 * 2^zoom / 180 screen pixels per degree.
 * @param {number} ppd
 * @returns {number|null}
 */
export function zoomForPixPerDeg(ppd) {
  const value = Number(ppd);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.log2((value * 180) / 256);
}

/**
 * Power-of-two pixels-per-degree steps that fit a Leaflet zoom range.
 * @param {number} minZoom
 * @param {number} maxZoom
 * @returns {number[]}
 */
export function pixPerDegChoices(minZoom, maxZoom) {
  const min = Number.isFinite(Number(minZoom)) ? Number(minZoom) : 0;
  const max = Number.isFinite(Number(maxZoom)) ? Number(maxZoom) : 18;
  const choices = [];
  for (let exp = 0; exp <= 20; exp += 1) {
    const ppd = 1 << exp;
    const zoom = zoomForPixPerDeg(ppd);
    if (zoom >= min - 1e-9 && zoom <= max + 1e-9) choices.push(ppd);
  }
  return choices;
}

/**
 * @param {number} ppd
 * @returns {string}
 */
export function formatPixPerDeg(ppd) {
  return `${ppd} Pix/Deg`;
}

/**
 * Round a zoom to the map's snap step. Leaflet's default snap is 1.
 * @param {number} zoom
 * @param {number} [snap]
 * @returns {number|null}
 */
export function snapZoom(zoom, snap = 1) {
  if (!Number.isFinite(zoom)) return null;
  const step = Number(snap);
  if (!Number.isFinite(step) || step <= 0) return zoom;
  return Math.round(zoom / step) * step;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installZoomCenter(map) {
  if (!map || map._jsmarsZoomCenter || typeof map.getContainer !== 'function' || typeof document === 'undefined') return null;
  const container = map.getContainer();
  if (!container) return null;

  const menu = document.createElement('div');
  menu.id = 'zoom-center-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', ZOOM_CENTER_LABEL);
  menu.hidden = true;
  menu.style.cssText = 'position:absolute;z-index:1200;display:none;flex-direction:column;min-width:168px;max-height:min(70dvh,360px);overflow:auto;background:#1e293b;border:1px solid #475569;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.45);';

  const label = document.createElement('div');
  label.id = 'zoom-center-label';
  label.textContent = ZOOM_CENTER_LABEL;
  label.style.cssText = 'padding:8px 12px;color:#94a3b8;font:600 12px/1.2 system-ui,sans-serif;';
  menu.appendChild(label);
  container.appendChild(menu);

  let point = null;

  function hide() {
    menu.hidden = true;
    menu.style.display = 'none';
    point = null;
  }

  function show(latlng, containerPoint) {
    point = latlng;
    menu.querySelectorAll('button').forEach((button) => button.remove());
    const choices = pixPerDegChoices(map.getMinZoom(), map.getMaxZoom());
    choices.forEach((ppd) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'menuitem');
      item.dataset.ppd = String(ppd);
      item.textContent = formatPixPerDeg(ppd);
      item.style.cssText = 'display:block;width:100%;min-height:44px;text-align:left;padding:8px 12px;background:transparent;color:#f8fafc;border:0;cursor:pointer;font:13px/1.2 system-ui,sans-serif;';
      item.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const zoom = zoomForPixPerDeg(ppd);
        if (!point || zoom == null) return;
        const snap = Number(map.options && map.options.zoomSnap);
        const stepped = snapZoom(zoom, Number.isFinite(snap) ? snap : 1);
        const next = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), stepped));
        const lat = Math.max(-90, Math.min(90, point.lat));
        map.setView([lat, point.lng], next, { animate: false });
        hide();
      });
      menu.appendChild(item);
    });

    menu.hidden = false;
    menu.style.display = 'flex';
    const width = menu.offsetWidth || 168;
    const height = menu.offsetHeight || 44;
    const size = typeof map.getSize === 'function' ? map.getSize() : { x: container.clientWidth, y: container.clientHeight };
    const left = Math.max(0, Math.min(containerPoint.x, Math.max(0, size.x - width)));
    const top = Math.max(0, Math.min(containerPoint.y, Math.max(0, size.y - height)));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }

  function onContextMenu(event) {
    const target = event.target;
    if (target && typeof target.closest === 'function' && target.closest('.leaflet-control, button, a, input, textarea, select')) return;
    const latlng = map.mouseEventToLatLng(event);
    if (!latlng || !Number.isFinite(latlng.lat) || !Number.isFinite(latlng.lng)) return;
    event.preventDefault();
    event.stopPropagation();
    show(latlng, map.mouseEventToContainerPoint(latlng));
  }

  function onKeyDown(event) {
    if (event.key === 'Escape' && !menu.hidden) hide();
  }

  function onPointerDown(event) {
    if (menu.hidden) return;
    if (event.target && menu.contains(event.target)) return;
    hide();
  }

  container.addEventListener('contextmenu', onContextMenu, true);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('pointerdown', onPointerDown, true);
  map._jsmarsZoomCenter = true;

  return {
    detach() {
      container.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
      menu.remove();
      delete map._jsmarsZoomCenter;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleZoomCenter() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installZoomCenter(map);
  }, 0);
}
