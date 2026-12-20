/**
 * Desktop Places names a new bookmark from the current location.
 * The save prompt starts with that coordinate string.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

/**
 * @param {number} value
 * @returns {string}
 */
function formatDegrees(value) {
  return String(Number(Number(value).toFixed(3)));
}

/**
 * @param {number} lng
 * @returns {number}
 */
function wrapLongitude(lng) {
  return ((((Number(lng) + 180) % 360) + 360) % 360) - 180;
}

/**
 * Lat, Lon name with up to 3 decimal places, matching the desktop default.
 * @param {number} lat
 * @param {number} lng
 * @returns {string}
 */
export function defaultBookmarkName(lat, lng) {
  const latitude = Number(lat);
  const longitude = wrapLongitude(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return '0°N, 0°E';
  }
  const latHemisphere = latitude < 0 ? 'S' : 'N';
  const lonHemisphere = longitude < 0 ? 'W' : 'E';
  return `${formatDegrees(Math.abs(latitude))}°${latHemisphere}, ${formatDegrees(Math.abs(longitude))}°${lonHemisphere}`;
}

let installed = false;
let originalAdd = null;
let originalRender = null;

function restoreDigitName(element, stored) {
  const shown = element?.textContent || '';
  // The list strips a leading emoji, and that pattern also matches a leading digit.
  if (element && /^\d/.test(stored) && stored !== shown && stored.endsWith(shown)) {
    element.textContent = stored;
  }
}

function restoreDigitNames(tool) {
  const names = tool.container?.querySelectorAll('.bookmark-name') || [];
  tool.bookmarks.forEach((bookmark, index) => {
    restoreDigitName(names[index], typeof bookmark?.name === 'string' ? bookmark.name : '');
  });
}

function repairRenderedDigitNames() {
  let bookmarks = [];
  try {
    bookmarks = JSON.parse(localStorage.getItem('jmars_bookmarks') || '[]');
  } catch (error) {
    bookmarks = [];
  }
  if (!Array.isArray(bookmarks)) return;
  const names = document.querySelectorAll('#bookmarks-tool-container .bookmark-name');
  bookmarks.forEach((bookmark, index) => {
    restoreDigitName(names[index], typeof bookmark?.name === 'string' ? bookmark.name : '');
  });
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkDefaultName() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalAdd = BookmarksTool.prototype.addCurrentView;
  originalRender = BookmarksTool.prototype.render;

  BookmarksTool.prototype.render = function renderBookmarkCoordinateNames() {
    originalRender.call(this);
    restoreDigitNames(this);
  };

  BookmarksTool.prototype.addCurrentView = function addBookmarkWithCoordinateName() {
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const suggested = defaultBookmarkName(center.lat, center.lng);
    const name = prompt('Enter a name for this bookmark:', suggested);
    if (!name) return;
    this.bookmarks.push(this.normalizeBookmark({
      id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      name,
      lat: center.lat,
      lng: center.lng,
      zoom,
      body: this.currentBody
    }));
    this.saveToStorage();
    this.render();
  };

  repairRenderedDigitNames();

  return {
    detach() {
      if (originalAdd) BookmarksTool.prototype.addCurrentView = originalAdd;
      if (originalRender) BookmarksTool.prototype.render = originalRender;
      installed = false;
    }
  };
}

export function scheduleBookmarkDefaultName() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkDefaultName();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
