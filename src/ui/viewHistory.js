/**
 * Recent map views, following the desktop place history.
 * Each body keeps 20 views. Pans and zooms within 500ms share one view.
 * Previous Place and Next Place restore the center and zoom.
 */

import { jmarsState } from '../jmars-state.js';

export const PLACE_HISTORY_LIMIT = 20;
export const PLACE_HISTORY_COALESCE_MS = 500;

function bodyKey(body) {
  return String(body || 'mars').toLowerCase();
}

function stackFor(stacks, body) {
  const key = bodyKey(body);
  if (!stacks.has(key)) {
    stacks.set(key, { places: [], version: 0, lastMark: null });
  }
  return stacks.get(key);
}

function applyVersion(stack, version) {
  if (version >= 0 && version < stack.places.length) {
    stack.lastMark = null;
    stack.version = version;
    return { ...stack.places[version] };
  }
  return null;
}

/**
 * @returns {{
 *   record: Function,
 *   back: Function,
 *   forward: Function,
 *   canBack: Function,
 *   canForward: Function,
 *   current: Function,
 *   places: Function
 * }}
 */
export function createPlaceHistory() {
  const stacks = new Map();

  return {
    record(body, place, time) {
      const stack = stackFor(stacks, body);
      const stamp = Number.isFinite(time) ? time : Date.now();
      const view = {
        lat: Number(place.lat),
        lng: Number(place.lng),
        zoom: Number(place.zoom)
      };
      const fresh = stack.places.length === 0
        || stack.lastMark == null
        || stamp - stack.lastMark > PLACE_HISTORY_COALESCE_MS;
      if (fresh) {
        if (stack.version + 1 < stack.places.length) {
          stack.places.splice(stack.version + 1);
        }
        if (stack.places.length === PLACE_HISTORY_LIMIT) {
          stack.version -= 1;
          stack.places.shift();
        }
        stack.places.push(view);
        applyVersion(stack, stack.version + 1);
        stack.lastMark = stamp;
      } else {
        stack.places[stack.version] = view;
      }
      return this.current(body);
    },
    back(body) {
      const stack = stackFor(stacks, body);
      return applyVersion(stack, stack.version - 1);
    },
    forward(body) {
      const stack = stackFor(stacks, body);
      return applyVersion(stack, stack.version + 1);
    },
    canBack(body) {
      const stack = stackFor(stacks, body);
      return stack.version > 0;
    },
    canForward(body) {
      const stack = stackFor(stacks, body);
      return stack.version + 1 < stack.places.length;
    },
    current(body) {
      const stack = stackFor(stacks, body);
      const place = stack.places[stack.version];
      return place ? { ...place } : null;
    },
    places(body) {
      return stackFor(stacks, body).places.map(place => ({ ...place }));
    }
  };
}

function sameView(a, b) {
  if (!a || !b) return false;
  return Math.abs(a.lat - b.lat) < 1e-9
    && Math.abs(a.lng - b.lng) < 1e-9
    && a.zoom === b.zoom;
}

function readView(map) {
  const center = map.getCenter();
  return { lat: center.lat, lng: center.lng, zoom: map.getZoom() };
}

export function isEditableTarget(target) {
  if (!target || !target.tagName) return false;
  const tag = target.tagName.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function makeButton(label, title) {
  const button = document.createElement('a');
  button.href = '#';
  button.role = 'button';
  button.textContent = label;
  button.title = title;
  button.setAttribute('aria-label', title.startsWith('Click to go to ')
    ? title.slice('Click to go to '.length)
    : title);
  button.style.cssText = 'width:44px;height:44px;line-height:44px;font-size:18px;text-align:center;';
  return button;
}

/**
 * Add Previous Place and Next Place beside the reset control.
 * @param {L.Map} map
 * @param {ReturnType<createPlaceHistory>} [history]
 * @returns {{ history: object, detach: Function }|null}
 */
export function installPlaceHistory(map, history = createPlaceHistory()) {
  if (!map || typeof L === 'undefined' || map._jsmarsPlaceHistory) return null;
  map._jsmarsPlaceHistory = true;

  const previous = makeButton('◀', 'Click to go to Previous Place');
  const next = makeButton('▶', 'Click to go to Next Place');
  let navigating = false;

  const activeBody = () => bodyKey(jmarsState.get('body'));

  const updateButtons = () => {
    const body = activeBody();
    const back = history.canBack(body);
    const fwd = history.canForward(body);
    previous.setAttribute('aria-disabled', back ? 'false' : 'true');
    next.setAttribute('aria-disabled', fwd ? 'false' : 'true');
    previous.style.opacity = back ? '1' : '0.35';
    next.style.opacity = fwd ? '1' : '0.35';
  };

  const restore = (place) => {
    if (!place) return;
    navigating = true;
    map.setView([place.lat, place.lng], place.zoom, { animate: false });
    navigating = false;
    updateButtons();
  };

  const onMove = () => {
    if (navigating) return;
    const body = activeBody();
    const view = readView(map);
    if (!sameView(history.current(body), view)) {
      history.record(body, view);
    }
    updateButtons();
  };

  const onKey = (event) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (isEditableTarget(event.target)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    restore(event.key === 'ArrowLeft' ? history.back(activeBody()) : history.forward(activeBody()));
  };

  const onClick = (event, direction) => {
    L.DomEvent.stop(event);
    const body = activeBody();
    restore(direction < 0 ? history.back(body) : history.forward(body));
  };

  previous.addEventListener('click', (event) => onClick(event, -1));
  next.addEventListener('click', (event) => onClick(event, 1));

  const control = L.control({ position: 'topright' });
  control.onAdd = () => {
    const bar = L.DomUtil.create('div', 'leaflet-bar leaflet-control place-history-control');
    bar.appendChild(previous);
    bar.appendChild(next);
    L.DomEvent.disableClickPropagation(bar);
    return bar;
  };
  control.addTo(map);

  map.on('moveend', onMove);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('jmars:body-changed', updateButtons);
  history.record(activeBody(), readView(map), Date.now());
  updateButtons();

  return {
    history,
    detach() {
      map.off('moveend', onMove);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('jmars:body-changed', updateButtons);
      control.remove();
      map._jsmarsPlaceHistory = false;
    }
  };
}
