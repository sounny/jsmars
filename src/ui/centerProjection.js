/**
 * Desktop status label "Center of projection".
 * Shows the map center as degrees and a hemisphere. The value follows the view.
 */

export const CENTER_PROJECTION_LABEL = 'Center of projection';
export const CENTER_PROJECTION_TITLE = 'Center of projection. The values change when using View->Recenter projection';

/**
 * Wrap a longitude into (-180, 180].
 * @param {number} lng
 * @returns {number}
 */
export function wrapCenterLongitude(lng) {
  const value = Number(lng);
  if (!Number.isFinite(value)) return NaN;
  const turns = ((value % 360) + 360) % 360;
  return turns > 180 ? turns - 360 : turns;
}

/**
 * @param {number} lat
 * @param {number} lng
 * @returns {string}
 */
export function formatCenterProjection(lat, lng) {
  const latNum = Number(lat);
  const lon = wrapCenterLongitude(lng);
  if (!Number.isFinite(latNum) || !Number.isFinite(lon)) return '';
  const clampedLat = Math.max(-90, Math.min(90, latNum));
  const latHemi = clampedLat >= 0 ? 'N' : 'S';
  const lonHemi = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(clampedLat).toFixed(3)}° ${latHemi}, ${Math.abs(lon).toFixed(3)}° ${lonHemi}`;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installCenterProjection(map) {
  if (!map || map._jsmarsCenterProjection || typeof map.getCenter !== 'function' || typeof document === 'undefined') return null;
  const bar = document.getElementById('status-bar');
  if (!bar || document.getElementById('center-of-projection')) return null;

  const item = document.createElement('div');
  item.id = 'center-of-projection';
  item.className = 'status-item';
  item.title = CENTER_PROJECTION_TITLE;
  item.setAttribute('aria-label', CENTER_PROJECTION_LABEL);
  item.style.cssText = 'display:inline-flex;align-items:center;color:#e2e8f0;font-family:monospace;font-weight:600;white-space:nowrap;';

  function paint() {
    const center = map.getCenter();
    const text = formatCenterProjection(center?.lat, center?.lng);
    item.textContent = text ? `${CENTER_PROJECTION_LABEL}: ${text}` : CENTER_PROJECTION_LABEL;
  }

  paint();
  bar.appendChild(item);
  map.on('move', paint);
  map.on('moveend', paint);
  map._jsmarsCenterProjection = true;

  return {
    detach() {
      map.off('move', paint);
      map.off('moveend', paint);
      item.remove();
      delete map._jsmarsCenterProjection;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleCenterProjection() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installCenterProjection(map);
  }, 0);
}
