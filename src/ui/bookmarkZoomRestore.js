/**
 * Desktop Places → Restore Zoom on Selection.
 * The desktop default leaves the current zoom alone when a bookmark is chosen.
 * JSMARS bookmarks store a zoom, so this option decides whether that zoom is applied.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';
import { normalizeBodyKey, switchActiveBody } from '../util/body.js';

export const RESTORE_ZOOM_KEY = 'jsmars.bookmarkRestoreZoom';
export const RESTORE_ZOOM_LABEL = 'Restore Zoom on Selection';

/**
 * @param {Storage} [storage]
 * @returns {boolean}
 */
export function readRestoreZoom(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return false;
  return storage.getItem(RESTORE_ZOOM_KEY) === '1';
}

/**
 * @param {boolean} enabled
 * @param {Storage} [storage]
 */
export function writeRestoreZoom(enabled, storage = globalThis.localStorage) {
  if (!storage || typeof storage.setItem !== 'function') return;
  storage.setItem(RESTORE_ZOOM_KEY, enabled ? '1' : '0');
}

/**
 * @param {{zoom?: number}|null} bookmark
 * @param {number} currentZoom
 * @param {boolean} restoreZoom
 * @returns {number}
 */
export function zoomForBookmark(bookmark, currentZoom, restoreZoom) {
  const current = Number(currentZoom);
  const fallback = Number.isFinite(current) ? current : 2;
  if (!restoreZoom) return fallback;
  const saved = Number(bookmark?.zoom);
  return Number.isFinite(saved) ? saved : fallback;
}

function patchBookmarkGoTo() {
  if (BookmarksTool.prototype._jsmarsZoomRestore) return;
  BookmarksTool.prototype._jsmarsZoomRestore = true;
  BookmarksTool.prototype.goTo = async function goToWithZoomChoice(bookmark) {
    if (!bookmark) return;
    const targetBody = normalizeBodyKey(bookmark.body);
    if (targetBody !== this.currentBody) {
      if (this.jmarsMap) {
        await Promise.resolve(switchActiveBody(this.jmarsMap, targetBody));
      } else {
        this.currentBody = targetBody;
      }
    }
    const zoom = zoomForBookmark(bookmark, this.map.getZoom(), readRestoreZoom());
    this.map.setView([bookmark.lat, bookmark.lng], zoom);
  };
}

function ensureCheckbox() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return null;
  let row = document.getElementById('bookmark-restore-zoom-row');
  if (row && row.parentElement === host.parentElement) return row;

  row = document.createElement('label');
  row.id = 'bookmark-restore-zoom-row';
  row.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;margin-top:6px;font-size:12px;color:#e2e8f0;cursor:pointer;';

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = 'bookmark-restore-zoom';
  input.checked = readRestoreZoom();
  input.setAttribute('aria-label', RESTORE_ZOOM_LABEL);
  input.style.cssText = 'width:18px;height:18px;';

  const text = document.createElement('span');
  text.textContent = RESTORE_ZOOM_LABEL;

  input.addEventListener('change', () => {
    writeRestoreZoom(input.checked);
  });

  row.appendChild(input);
  row.appendChild(text);
  host.insertAdjacentElement('afterend', row);
  return row;
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkZoomRestore() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (document.getElementById('bookmark-restore-zoom')) return null;
  if (!document.getElementById('bookmarks-tool-container')) return null;

  patchBookmarkGoTo();
  ensureCheckbox();

  const host = document.getElementById('bookmarks-tool-container');
  const observer = new MutationObserver(() => {
    ensureCheckbox();
  });
  observer.observe(host, { childList: true });

  return {
    detach() {
      observer.disconnect();
      document.getElementById('bookmark-restore-zoom-row')?.remove();
    }
  };
}

export function scheduleBookmarkZoomRestore() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('bookmarks-tool-container')) installBookmarkZoomRestore();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
