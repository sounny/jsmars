/**
 * Desktop Places keeps bookmarks in a case-insensitive name order.
 * The saved-views list and JSON export follow that order.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

/**
 * Readable name for ordering. Leading emoji and variation selectors are ignored.
 * @param {string} raw
 * @returns {string}
 */
export function readableBookmarkName(raw) {
  const text = typeof raw === 'string' ? raw : '';
  const clean = text
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
    .replace(/^[\s\p{P}\p{S}]+/u, '')
    .trim();
  return clean || text || 'Unnamed Bookmark';
}

/**
 * Display name used by the saved-views list, with a leading emoji removed.
 * @param {object} bookmark
 * @returns {string}
 */
export function bookmarkSortName(bookmark) {
  const raw = typeof bookmark?.name === 'string' ? bookmark.name : '';
  return readableBookmarkName(raw);
}

/**
 * @param {Array<object>} bookmarks
 * @returns {Array<object>}
 */
export function sortBookmarksByName(bookmarks) {
  return (Array.isArray(bookmarks) ? bookmarks : []).slice().sort((a, b) => {
    return bookmarkSortName(a).localeCompare(bookmarkSortName(b), undefined, { sensitivity: 'accent' });
  });
}

let installed = false;
let originalRender = null;
let originalExport = null;

function sortRenderedList() {
  const list = document.querySelector('#bookmarks-tool-container .bookmark-card-list');
  if (!list) return;
  const items = [...list.querySelectorAll('.bookmark-list-item')];
  items.sort((a, b) => {
    const left = readableBookmarkName(a.querySelector('.bookmark-name')?.textContent || '');
    const right = readableBookmarkName(b.querySelector('.bookmark-name')?.textContent || '');
    return left.localeCompare(right, undefined, { sensitivity: 'accent' });
  });
  items.forEach((item) => list.appendChild(item));
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkSort() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalRender = BookmarksTool.prototype.render;
  originalExport = BookmarksTool.prototype.exportJSON;

  BookmarksTool.prototype.render = function renderSortedBookmarks() {
    const all = this.bookmarks;
    this.bookmarks = sortBookmarksByName(all);
    try {
      originalRender.call(this);
    } finally {
      this.bookmarks = all;
    }
  };

  BookmarksTool.prototype.exportJSON = function exportSortedBookmarks() {
    const all = this.bookmarks;
    this.bookmarks = sortBookmarksByName(all);
    try {
      originalExport.call(this);
    } finally {
      this.bookmarks = all;
    }
  };

  sortRenderedList();

  return {
    detach() {
      if (originalRender) BookmarksTool.prototype.render = originalRender;
      if (originalExport) BookmarksTool.prototype.exportJSON = originalExport;
      installed = false;
    }
  };
}

export function scheduleBookmarkSort() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkSort();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
