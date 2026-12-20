/**
 * Desktop Places can restore the saved projection when a bookmark is selected.
 * The web map stores the current viewpoint with each new bookmark.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

export const BOOKMARK_PROJECTION_KEY = 'jsmars.bookmarkRestoreProjection';

const PROJECTION_BUTTONS = {
  cylindrical: 'proj-btn-cyl',
  north_polar: 'proj-btn-north',
  south_polar: 'proj-btn-south'
};

/**
 * @param {string} value
 * @returns {string}
 */
export function normalizeBookmarkProjection(value) {
  return PROJECTION_BUTTONS[value] ? value : 'cylindrical';
}

/**
 * @returns {string}
 */
export function currentBookmarkProjection() {
  if (document.getElementById('proj-btn-north')?.classList.contains('active')) return 'north_polar';
  if (document.getElementById('proj-btn-south')?.classList.contains('active')) return 'south_polar';
  return 'cylindrical';
}

/**
 * @returns {boolean}
 */
export function readRestoreProjection() {
  const stored = localStorage.getItem(BOOKMARK_PROJECTION_KEY);
  if (stored === null) return true;
  return stored === '1';
}

/**
 * @param {boolean} enabled
 */
export function writeRestoreProjection(enabled) {
  localStorage.setItem(BOOKMARK_PROJECTION_KEY, enabled ? '1' : '0');
}

/**
 * @param {string} projection
 */
export function applyBookmarkProjection(projection) {
  const key = normalizeBookmarkProjection(projection);
  const button = document.getElementById(PROJECTION_BUTTONS[key]);
  if (button && !button.classList.contains('active')) button.click();
}

let installed = false;
let originalAdd = null;
let originalGoTo = null;
let originalRender = null;

function addRestoreControl(tool) {
  const card = tool.container?.querySelector('.titanium-card');
  if (!card || card.querySelector('#bookmark-restore-projection')) return;

  const row = document.createElement('label');
  row.id = 'bookmark-restore-projection-row';
  row.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 8px;color:#e2e8f0;font-size:12px;';

  const box = document.createElement('input');
  box.type = 'checkbox';
  box.id = 'bookmark-restore-projection';
  box.checked = readRestoreProjection();
  box.style.cssText = 'width:18px;height:18px;';
  box.addEventListener('change', () => writeRestoreProjection(box.checked));

  const text = document.createElement('span');
  text.textContent = 'Restore Projection on Selection';

  row.appendChild(box);
  row.appendChild(text);
  const list = card.querySelector('.bookmark-card-list');
  if (list) card.insertBefore(row, list);
  else card.appendChild(row);
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkProjection() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalAdd = BookmarksTool.prototype.addCurrentView;
  originalGoTo = BookmarksTool.prototype.goTo;
  originalRender = BookmarksTool.prototype.render;

  BookmarksTool.prototype.addCurrentView = function addBookmarkWithProjection() {
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const name = prompt('Enter a name for this bookmark:', `ROI ${this.bookmarks.length + 1}`);
    if (!name) return;
    this.bookmarks.push(this.normalizeBookmark({
      id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      name,
      lat: center.lat,
      lng: center.lng,
      zoom,
      body: this.currentBody,
      projection: currentBookmarkProjection()
    }));
    this.saveToStorage();
    this.render();
  };

  BookmarksTool.prototype.goTo = async function goToBookmarkProjection(bookmark) {
    if (bookmark?.projection && readRestoreProjection()) {
      applyBookmarkProjection(bookmark.projection);
    }
    return originalGoTo.call(this, bookmark);
  };

  BookmarksTool.prototype.render = function renderBookmarkProjection() {
    originalRender.call(this);
    addRestoreControl(this);
  };

  const container = document.getElementById('bookmarks-tool-container');
  if (container?.querySelector('.titanium-card')) {
    addRestoreControl({ container });
  }

  return {
    detach() {
      if (originalAdd) BookmarksTool.prototype.addCurrentView = originalAdd;
      if (originalGoTo) BookmarksTool.prototype.goTo = originalGoTo;
      if (originalRender) BookmarksTool.prototype.render = originalRender;
      document.getElementById('bookmark-restore-projection-row')?.remove();
      installed = false;
    }
  };
}

export function scheduleBookmarkProjection() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkProjection();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
