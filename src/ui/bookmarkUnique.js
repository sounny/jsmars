/**
 * Desktop Places names are unique.
 * Saving a bookmark whose name matches an existing bookmark, ignoring case,
 * replaces that bookmark with the current view.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

/**
 * @param {string} name
 * @returns {string}
 */
export function bookmarkNameKey(name) {
  return typeof name === 'string' ? name.trim().toLowerCase() : '';
}

/**
 * Keep the last bookmark for each name, ignoring case.
 * @param {Array<object>} bookmarks
 * @returns {Array<object>}
 */
export function collapseDuplicateBookmarks(bookmarks) {
  if (!Array.isArray(bookmarks)) return [];
  const kept = [];
  const indexByKey = new Map();
  for (const bookmark of bookmarks) {
    if (!bookmark) continue;
    const key = bookmarkNameKey(bookmark.name);
    if (!key) {
      kept.push(bookmark);
      continue;
    }
    if (indexByKey.has(key)) {
      kept[indexByKey.get(key)] = bookmark;
    } else {
      indexByKey.set(key, kept.length);
      kept.push(bookmark);
    }
  }
  return kept;
}

/**
 * Replace the bookmark with the same name, or append a new one.
 * @param {Array<object>} bookmarks
 * @param {object} incoming
 * @returns {Array<object>}
 */
export function upsertBookmarkByName(bookmarks, incoming) {
  const list = Array.isArray(bookmarks) ? bookmarks.slice() : [];
  if (!incoming) return list;
  const key = bookmarkNameKey(incoming.name);
  if (!key) {
    list.push(incoming);
    return list;
  }
  const index = list.findIndex((bookmark) => bookmarkNameKey(bookmark?.name) === key);
  if (index < 0) {
    list.push(incoming);
    return list;
  }
  const previous = list[index] || {};
  list[index] = { ...incoming, id: previous.id || incoming.id };
  return list.filter((bookmark, i) => i === index || bookmarkNameKey(bookmark?.name) !== key);
}

let installed = false;
let originalAdd = null;
let sizing = false;

function sizeSaveButton() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return;
  host.querySelectorAll('button').forEach((button) => {
    if ((button.textContent || '').trim() !== 'Save') return;
    button.style.minWidth = '44px';
    button.style.minHeight = '44px';
  });
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkUnique() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalAdd = BookmarksTool.prototype.addCurrentView;

  BookmarksTool.prototype.addCurrentView = function addUniqueBookmark() {
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const name = prompt('Enter a name for this bookmark:', `ROI ${this.bookmarks.length + 1}`);
    if (!name) return;
    const incoming = this.normalizeBookmark({
      id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      name,
      lat: center.lat,
      lng: center.lng,
      zoom,
      body: this.currentBody
    });
    this.bookmarks = upsertBookmarkByName(this.bookmarks, incoming);
    this.saveToStorage();
    this.render();
    sizeSaveButton();
  };

  const host = document.getElementById('bookmarks-tool-container');
  const observer = host ? new MutationObserver(() => {
    if (sizing) return;
    sizing = true;
    observer.disconnect();
    try {
      sizeSaveButton();
    } finally {
      sizing = false;
      observer.observe(host, { childList: true, subtree: true });
    }
  }) : null;
  sizeSaveButton();
  if (observer && host) observer.observe(host, { childList: true, subtree: true });

  return {
    detach() {
      observer?.disconnect();
      if (originalAdd) BookmarksTool.prototype.addCurrentView = originalAdd;
      installed = false;
    }
  };
}

export function scheduleBookmarkUnique() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('bookmarks-tool-container')) installBookmarkUnique();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
  setTimeout(run, 250);
}
