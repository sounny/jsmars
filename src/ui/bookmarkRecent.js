/**
 * Desktop Places keeps a Recent list of map views for the current body.
 * Newest views are at the top. Choosing one restores that center and zoom.
 */

import { jmarsState } from '../jmars-state.js';
import { EVENTS } from '../constants.js';
import { normalizeBodyKey } from '../util/body.js';

export const RECENT_PLACE_LIMIT = 20;
export const RECENT_PLACE_COALESCE_MS = 500;

/**
 * @param {number} value
 * @returns {string}
 */
function formatCoord(value) {
  return Number(value).toFixed(2);
}

/**
 * @param {{lat:number, lng:number, zoom:number}} place
 * @returns {string}
 */
export function recentPlaceLabel(place) {
  return `${formatCoord(place.lat)}°, ${formatCoord(place.lng)}° · zoom ${place.zoom}`;
}

/**
 * @returns {{
 *   record: Function,
 *   list: Function,
 *   select: Function
 * }}
 */
export function createRecentPlaces() {
  const stacks = new Map();

  function stackFor(body) {
    const key = normalizeBodyKey(body);
    if (!stacks.has(key)) stacks.set(key, { places: [], index: -1, lastMark: null });
    return stacks.get(key);
  }

  return {
    record(body, place, time) {
      const stack = stackFor(body);
      const stamp = Number.isFinite(time) ? time : Date.now();
      const view = {
        lat: Number(place.lat),
        lng: Number(place.lng),
        zoom: Number(place.zoom)
      };
      if (!Number.isFinite(view.lat) || !Number.isFinite(view.lng) || !Number.isFinite(view.zoom)) {
        return this.list(body);
      }
      const fresh = stack.places.length === 0
        || stack.lastMark == null
        || stamp - stack.lastMark > RECENT_PLACE_COALESCE_MS;
      if (fresh) {
        if (stack.index + 1 < stack.places.length) {
          stack.places.splice(stack.index + 1);
        }
        if (stack.places.length === RECENT_PLACE_LIMIT) {
          stack.places.shift();
          stack.index -= 1;
        }
        stack.places.push(view);
        stack.index = stack.places.length - 1;
        stack.lastMark = stamp;
      } else if (stack.index >= 0) {
        stack.places[stack.index] = view;
      }
      return this.list(body);
    },
    list(body) {
      const stack = stackFor(body);
      return stack.places.map((place, index) => ({ ...place, index })).reverse();
    },
    select(body, index) {
      const stack = stackFor(body);
      if (index < 0 || index >= stack.places.length) return null;
      stack.index = index;
      stack.lastMark = null;
      return { ...stack.places[index] };
    }
  };
}

let installed = false;
let history = null;
let applying = false;
let observer = null;

function currentBody() {
  return normalizeBodyKey(jmarsState.get('body') || 'mars');
}

function renderRecent() {
  const container = document.getElementById('bookmarks-tool-container');
  if (!container || !history) return;
  let card = document.getElementById('bookmark-recent-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'bookmark-recent-card';
    card.className = 'titanium-card';
    card.style.marginTop = '8px';
  }

  card.replaceChildren();
  const title = document.createElement('div');
  title.className = 'titanium-card-title';
  title.textContent = 'Recent';
  card.appendChild(title);

  const places = history.list(currentBody());
  if (places.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'padding:10px 8px;color:#64748b;font-size:11px;';
    empty.textContent = 'No recent views yet.';
    card.appendChild(empty);
  } else {
    places.forEach((place) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tool-btn bookmark-recent-item';
      button.dataset.recentIndex = String(place.index);
      button.textContent = recentPlaceLabel(place);
      button.style.cssText = 'display:block;width:100%;min-height:44px;margin-top:4px;text-align:left;';
      button.addEventListener('click', () => {
        const chosen = history.select(currentBody(), place.index);
        const map = globalThis.window?.jmars?.map;
        if (!chosen || !map) return;
        applying = true;
        map.setView([chosen.lat, chosen.lng], chosen.zoom, { animate: false });
        applying = false;
        renderRecent();
      });
      card.appendChild(button);
    });
  }

  if (card.parentElement !== container) container.appendChild(card);
}

function recordCurrentView() {
  const map = globalThis.window?.jmars?.map;
  if (!map || !history || applying) return;
  const center = map.getCenter();
  history.record(currentBody(), { lat: center.lat, lng: center.lng, zoom: map.getZoom() });
  renderRecent();
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkRecent() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  const map = globalThis.window?.jmars?.map;
  if (!map) return null;
  installed = true;
  history = createRecentPlaces();

  map.on('moveend', recordCurrentView);
  document.addEventListener(EVENTS.BODY_CHANGED, renderRecent);
  recordCurrentView();

  const container = document.getElementById('bookmarks-tool-container');
  if (container) {
    observer = new MutationObserver(() => {
      if (!document.getElementById('bookmark-recent-card')) renderRecent();
    });
    observer.observe(container, { childList: true });
  }

  return {
    detach() {
      map.off('moveend', recordCurrentView);
      document.removeEventListener(EVENTS.BODY_CHANGED, renderRecent);
      observer?.disconnect();
      observer = null;
      document.getElementById('bookmark-recent-card')?.remove();
      history = null;
      installed = false;
    }
  };
}

export function scheduleBookmarkRecent() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkRecent();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
