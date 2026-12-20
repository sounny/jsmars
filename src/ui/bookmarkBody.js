/**
 * Desktop Places stores bookmarks under the current body and reloads that
 * body's list when the body changes. The saved-views list follows the same rule.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';
import { jmarsState } from '../jmars-state.js';
import { EVENTS } from '../constants.js';
import { normalizeBodyKey } from '../util/body.js';

/**
 * @param {Array<object>} bookmarks
 * @param {string} body
 * @returns {Array<object>}
 */
export function bookmarksForBody(bookmarks, body) {
  const key = normalizeBodyKey(body);
  return (Array.isArray(bookmarks) ? bookmarks : []).filter((bookmark) => {
    return normalizeBodyKey(bookmark?.body || key) === key;
  });
}

let installed = false;
let originalRender = null;
let originalExport = null;

function currentBody() {
  return normalizeBodyKey(jmarsState.get('body') || 'mars');
}

function hideOtherBodies() {
  const body = currentBody();
  const container = document.getElementById('bookmarks-tool-container');
  if (!container) return;
  container.querySelectorAll('.bookmark-list-item').forEach((item) => {
    const badge = item.querySelector('.bookmark-badge');
    const itemBody = normalizeBodyKey(badge?.textContent || body);
    const show = itemBody === body;
    item.hidden = !show;
    item.style.display = show ? '' : 'none';
  });
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkBody() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalRender = BookmarksTool.prototype.render;
  originalExport = BookmarksTool.prototype.exportJSON;

  BookmarksTool.prototype.render = function renderCurrentBodyBookmarks() {
    const all = this.bookmarks;
    this.bookmarks = bookmarksForBody(all, this.currentBody);
    try {
      originalRender.call(this);
    } finally {
      this.bookmarks = all;
    }
  };

  BookmarksTool.prototype.exportJSON = function exportCurrentBodyBookmarks() {
    const all = this.bookmarks;
    this.bookmarks = bookmarksForBody(all, this.currentBody);
    try {
      originalExport.call(this);
    } finally {
      this.bookmarks = all;
    }
  };

  hideOtherBodies();
  document.addEventListener(EVENTS.BODY_CHANGED, hideOtherBodies);

  return {
    detach() {
      document.removeEventListener(EVENTS.BODY_CHANGED, hideOtherBodies);
      if (originalRender) BookmarksTool.prototype.render = originalRender;
      if (originalExport) BookmarksTool.prototype.exportJSON = originalExport;
      installed = false;
    }
  };
}

export function scheduleBookmarkBody() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkBody();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
