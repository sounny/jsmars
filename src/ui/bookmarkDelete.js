/**
 * Desktop Places asks before deleting a bookmark and names the place.
 * The confirmation shows that name as text.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

export const BOOKMARK_DELETE_TITLE = 'Confirm Bookmark Deletion';

/**
 * @param {string} name
 * @returns {string}
 */
export function bookmarkDeleteMessage(name) {
  const label = typeof name === 'string' && name.trim() ? name : 'Unnamed Bookmark';
  return `Are you sure you want to delete bookmarked Place named ${label}`;
}

let dialog = null;
let installed = false;
let originalRemove = null;
let sizing = false;

function closeDialog() {
  dialog?.remove();
  dialog = null;
}

function sizeDeleteButtons() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return;
  host.querySelectorAll('.bookmark-delete-btn').forEach((button) => {
    button.style.minWidth = '44px';
    button.style.minHeight = '44px';
  });
}

function openDeleteDialog(name, onConfirm) {
  closeDialog();
  dialog = document.createElement('div');
  dialog.id = 'bookmark-delete-backdrop';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'bookmark-delete-title');
  dialog.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.72);z-index:5600;display:flex;align-items:center;justify-content:center;padding:16px;';

  const panel = document.createElement('div');
  panel.style.cssText = 'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:16px;width:min(360px,100%);display:flex;flex-direction:column;gap:8px;';

  const title = document.createElement('h2');
  title.id = 'bookmark-delete-title';
  title.textContent = BOOKMARK_DELETE_TITLE;
  title.style.cssText = 'margin:0;font-size:16px;';

  const message = document.createElement('p');
  message.id = 'bookmark-delete-message';
  message.textContent = bookmarkDeleteMessage(name);
  message.style.cssText = 'margin:0;font-size:13px;color:#cbd5e1;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;';

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.id = 'bookmark-delete-confirm';
  confirmBtn.className = 'tool-btn';
  confirmBtn.textContent = 'Delete';
  confirmBtn.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.id = 'bookmark-delete-cancel';
  cancelBtn.className = 'tool-btn';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  confirmBtn.addEventListener('click', () => {
    closeDialog();
    onConfirm();
  });
  cancelBtn.addEventListener('click', closeDialog);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDialog();
  });

  actions.appendChild(confirmBtn);
  actions.appendChild(cancelBtn);
  panel.appendChild(title);
  panel.appendChild(message);
  panel.appendChild(actions);
  dialog.appendChild(panel);
  document.body.appendChild(dialog);
  cancelBtn.focus();
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkDelete() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  originalRemove = BookmarksTool.prototype.remove;

  BookmarksTool.prototype.remove = function confirmBookmarkDelete(id) {
    const bookmark = (this.bookmarks || []).find((item) => item && item.id === id);
    if (!bookmark) return;
    openDeleteDialog(bookmark.name, () => {
      this.bookmarks = this.bookmarks.filter((item) => item.id !== id);
      this.saveToStorage();
      this.render();
      sizeDeleteButtons();
    });
  };

  const host = document.getElementById('bookmarks-tool-container');
  const observer = host ? new MutationObserver(() => {
    if (sizing) return;
    sizing = true;
    observer.disconnect();
    try {
      sizeDeleteButtons();
    } finally {
      sizing = false;
      observer.observe(host, { childList: true, subtree: true });
    }
  }) : null;
  sizeDeleteButtons();
  if (observer && host) observer.observe(host, { childList: true, subtree: true });

  return {
    detach() {
      observer?.disconnect();
      closeDialog();
      if (originalRemove) BookmarksTool.prototype.remove = originalRemove;
      installed = false;
    }
  };
}

export function scheduleBookmarkDelete() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('bookmarks-tool-container')) installBookmarkDelete();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
  setTimeout(run, 250);
}
