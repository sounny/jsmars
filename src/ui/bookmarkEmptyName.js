/**
 * Desktop Places rejects an empty bookmark name.
 * A name that is blank after trimming is not saved, and the message is
 * "Bookmark name cannot be empty".
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

export const BOOKMARK_EMPTY_NAME_MESSAGE = 'Bookmark name cannot be empty';

/**
 * @param {string|null|undefined} name
 * @returns {boolean}
 */
export function isBlankBookmarkName(name) {
  return typeof name !== 'string' || name.trim() === '';
}

let dialog = null;
let installed = false;
let originalAdd = null;

function closeDialog() {
  dialog?.remove();
  dialog = null;
}

function showEmptyNameMessage() {
  closeDialog();
  dialog = document.createElement('div');
  dialog.id = 'bookmark-empty-name-backdrop';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'bookmark-empty-name-message');
  dialog.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.72);z-index:5600;display:flex;align-items:center;justify-content:center;padding:16px;';

  const panel = document.createElement('div');
  panel.style.cssText = 'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:16px;width:min(360px,100%);display:flex;flex-direction:column;gap:12px;';

  const message = document.createElement('p');
  message.id = 'bookmark-empty-name-message';
  message.textContent = BOOKMARK_EMPTY_NAME_MESSAGE;
  message.style.cssText = 'margin:0;font-size:14px;';

  const ok = document.createElement('button');
  ok.type = 'button';
  ok.id = 'bookmark-empty-name-ok';
  ok.className = 'tool-btn';
  ok.textContent = 'OK';
  ok.style.cssText = 'min-width:44px;min-height:44px;';
  ok.addEventListener('click', closeDialog);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' || event.key === 'Enter') closeDialog();
  });

  panel.appendChild(message);
  panel.appendChild(ok);
  dialog.appendChild(panel);
  document.body.appendChild(dialog);
  ok.focus();
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkEmptyName() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalAdd = BookmarksTool.prototype.addCurrentView;

  BookmarksTool.prototype.addCurrentView = function rejectEmptyBookmarkName() {
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const name = prompt('Enter a name for this bookmark:', `ROI ${this.bookmarks.length + 1}`);
    if (name == null) return;
    if (isBlankBookmarkName(name)) {
      showEmptyNameMessage();
      return;
    }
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

  return {
    detach() {
      closeDialog();
      if (originalAdd) BookmarksTool.prototype.addCurrentView = originalAdd;
      installed = false;
    }
  };
}

export function scheduleBookmarkEmptyName() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkEmptyName();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
