/**
 * Desktop "Reset Projection to 0N, 0E".
 * The view center returns to the equator and prime meridian.
 * The current zoom stays where it is.
 */

export const RESET_PROJECTION_LAT = 0;
export const RESET_PROJECTION_LNG = 0;

/**
 * @param {number} zoom
 * @returns {{lat: number, lng: number, zoom: number}}
 */
export function resetProjectionTarget(zoom) {
  const nextZoom = Number(zoom);
  return {
    lat: RESET_PROJECTION_LAT,
    lng: RESET_PROJECTION_LNG,
    zoom: Number.isFinite(nextZoom) ? nextZoom : 0
  };
}

/**
 * Add the reset-projection control to the map.
 * @param {L.Map} map
 * @returns {HTMLElement|null}
 */
export function installResetProjection(map) {
  if (!map || typeof L === 'undefined' || map._jsmarsResetProjection) return null;
  map._jsmarsResetProjection = true;

  const button = document.createElement('a');
  button.href = '#';
  button.id = 'reset-projection-btn';
  button.role = 'button';
  button.textContent = '0N, 0E';
  button.title = 'Reset Projection to 0N, 0E';
  button.setAttribute('aria-label', 'Reset Projection to 0N, 0E');
  button.style.cssText = 'min-width:44px;min-height:44px;width:auto;height:44px;line-height:44px;padding:0 8px;font-size:12px;text-align:center;';

  button.addEventListener('click', (event) => {
    L.DomEvent.stop(event);
    const target = resetProjectionTarget(map.getZoom());
    map.setView([target.lat, target.lng], target.zoom, { animate: false });
  });

  const control = L.control({ position: 'topright' });
  control.onAdd = () => {
    const bar = L.DomUtil.create('div', 'leaflet-bar leaflet-control reset-projection-control');
    bar.appendChild(button);
    L.DomEvent.disableClickPropagation(bar);
    return bar;
  };
  control.addTo(map);
  return button;
}
