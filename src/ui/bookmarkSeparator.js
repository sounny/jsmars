/**
 * Desktop Places stores each bookmark as a file named after the place.
 * A name that contains a path separator is rejected.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

/**
 * @param {string} name
 * @returns {string}
 */
export function bookmarkSeparatorMessage(name) {
  const text = typeof name === 'string' ? name : '';
  if (text.includes('/') && text.includes('\\')) {
    return "Name may not contain path separator '/' or '\\'";
  }
  if (text.includes('\\')) return "Name may not contain path separator '\\'";
  return "Name may not contain path separator '/'";
}

/**
 * @param {string} name
 * @returns {boolean}
 */
export function bookmarkNameHasSeparator(name) {
  return typeof name === 'string' && (name.includes('/') || name.includes('\\'));
}

let dialog = null;
let installed = false;
let originalAdd = null;

function closeDialog() {
  dialog?.remove();
  dialog = null;
}

function showSeparatorMessage(name) {
  closeDialog();
  dialog = document.createElement('div');
  dialog.id = 'bookmark-separator-backdrop';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'bookmark-separator-message');
  dialog.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.72);z-index:5600;display:flex;align-items:center;justify-content:center;padding:16px;';

  const panel = document.createElement('div');
  panel.style.cssText = 'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:16px;width:min(360px,100%);display:flex;flex-direction:column;gap:12px;';

  const message = document.createElement('p');
  message.id = 'bookmark-separator-message';
  message.textContent = bookmarkSeparatorMessage(name);
  message.style.cssText = 'margin:0;font-size:14px;';

  const ok = document.createElement('button');
  ok.type = 'button';
  ok.id = 'bookmark-separator-ok';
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
export function installBookmarkSeparator() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalAdd = BookmarksTool.prototype.addCurrentView;

  BookmarksTool.prototype.addCurrentView = function rejectBookmarkSeparator() {
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const name = prompt('Enter a name for this bookmark:', `ROI ${this.bookmarks.length + 1}`);
    if (!name) return;
    if (bookmarkNameHasSeparator(name)) {
      showSeparatorMessage(name);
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

export function scheduleBookmarkSeparator() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkSeparator();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
