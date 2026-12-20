/**
 * Desktop View → Navigation menu.
 * Arrow keys move the center by half the current view.
 * Page Down doubles the pixels-per-degree (one zoom step in).
 * Page Up halves it (one zoom step out).
 * Keys are ignored while typing, while a control outside the map has focus,
 * and while the Investigate tool is active.
 */

export const NAV_PAN_FRACTION = 0.5;

/**
 * @param {string} key
 * @returns {{type:'pan', direction:string}|{type:'zoom', delta:number}|null}
 */
export function navigationAction(key) {
  switch (key) {
    case 'ArrowRight': return { type: 'pan', direction: 'right' };
    case 'ArrowLeft': return { type: 'pan', direction: 'left' };
    case 'ArrowUp': return { type: 'pan', direction: 'up' };
    case 'ArrowDown': return { type: 'pan', direction: 'down' };
    case 'PageDown': return { type: 'zoom', delta: 1 };
    case 'PageUp': return { type: 'zoom', delta: -1 };
    default: return null;
  }
}

function wrapLongitude(lng) {
  const wrapped = ((lng + 180) % 360 + 360) % 360 - 180;
  if (Object.is(wrapped, -0)) return 0;
  return wrapped === -180 ? 180 : wrapped;
}

/**
 * @param {{lat:number, lng:number}} center
 * @param {{west:number, east:number, south:number, north:number}} bounds
 * @param {'left'|'right'|'up'|'down'} direction
 * @returns {{lat:number, lng:number}|null}
 */
export function panByHalfView(center, bounds, direction) {
  const lat = Number(center?.lat);
  const lng = Number(center?.lng);
  const west = Number(bounds?.west);
  const east = Number(bounds?.east);
  const south = Number(bounds?.south);
  const north = Number(bounds?.north);
  if (![lat, lng, west, east, south, north].every(Number.isFinite)) return null;

  let width = east - west;
  if (width < 0) width += 360;
  const height = north - south;
  const halfW = width * NAV_PAN_FRACTION;
  const halfH = height * NAV_PAN_FRACTION;

  let nextLat = lat;
  let nextLng = lng;
  if (direction === 'right') nextLng += halfW;
  else if (direction === 'left') nextLng -= halfW;
  else if (direction === 'up') nextLat += halfH;
  else if (direction === 'down') nextLat -= halfH;
  else return null;

  return {
    lat: Math.max(-90, Math.min(90, nextLat)),
    lng: wrapLongitude(nextLng)
  };
}

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName ? target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return Boolean(target.isContentEditable);
}

function focusAllowsNavigation(event, map) {
  const target = event.target;
  if (!target || isEditableTarget(target)) return false;
  const container = typeof map.getContainer === 'function' ? map.getContainer() : null;
  if (target === document.body || target === document.documentElement) return true;
  return Boolean(container && (target === container || container.contains(target)));
}

function investigateIsActive() {
  const button = document.getElementById('investigate-tool-btn');
  return Boolean(button && button.classList.contains('active'));
}

let installedMap = null;

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installMapNavigation(map) {
  if (!map || typeof document === 'undefined') return null;
  if (installedMap === map) return null;

  const onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const action = navigationAction(event.key);
    if (!action) return;
    if (!focusAllowsNavigation(event, map)) return;
    if (investigateIsActive()) return;

    if (action.type === 'pan') {
      const bounds = map.getBounds();
      const center = map.getCenter();
      const next = panByHalfView(
        { lat: center.lat, lng: center.lng },
        {
          west: bounds.getWest(),
          east: bounds.getEast(),
          south: bounds.getSouth(),
          north: bounds.getNorth()
        },
        action.direction
      );
      if (!next) return;
      event.preventDefault();
      event.stopPropagation();
      map.setView([next.lat, next.lng], map.getZoom(), { animate: false });
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    if (action.delta > 0) map.zoomIn(action.delta, { animate: false });
    else map.zoomOut(-action.delta, { animate: false });
  };

  document.addEventListener('keydown', onKeyDown, true);
  installedMap = map;
  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown, true);
      if (installedMap === map) installedMap = null;
    }
  };
}
