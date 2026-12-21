/**
 * Desktop Places → Edit Bookmark.
 * The desktop dialog edits the bookmark name and shows the place.
 * These web bookmarks do not store desktop menu labels, so the dialog edits the name only.
 */

import { BookmarksTool } from '../features/bookmarks/BookmarksTool.js';

export const EDIT_BOOKMARK_LABEL = 'Edit Bookmark';

/**
 * @param {string} name
 * @returns {string}
 */
export function cleanBookmarkName(name) {
  return typeof name === 'string' ? name.trim() : '';
}

/**
 * @param {object} bookmark
 * @param {string} name
 * @returns {{ok: boolean, name?: string, error?: string}}
 */
export function renameBookmark(bookmark, name) {
  const next = cleanBookmarkName(name);
  if (!bookmark || typeof bookmark !== 'object') {
    return { ok: false, error: 'Bookmark name cannot be empty' };
  }
  if (!next) return { ok: false, error: 'Bookmark name cannot be empty' };
  bookmark.name = next;
  return { ok: true, name: next };
}

/**
 * @param {object} bookmark
 * @returns {string}
 */
export function formatBookmarkPlace(bookmark) {
  if (!bookmark) return '';
  const lat = Number(bookmark.lat);
  const lng = Number(bookmark.lng);
  const body = bookmark.body ? String(bookmark.body) : '';
  const coords = Number.isFinite(lat) && Number.isFinite(lng)
    ? `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`
    : '';
  return [body, coords].filter(Boolean).join(' · ');
}

let activeTool = null;
let dialog = null;

function readStoredBookmarks() {
  try {
    const parsed = JSON.parse(localStorage.getItem('jmars_bookmarks') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function writeStoredBookmarks(bookmarks) {
  localStorage.setItem('jmars_bookmarks', JSON.stringify(bookmarks));
}

function mergeStoredNames(tool) {
  if (!tool || !Array.isArray(tool.bookmarks)) return;
  const stored = readStoredBookmarks();
  const byId = new Map(stored.filter((bookmark) => bookmark?.id).map((bookmark) => [bookmark.id, bookmark]));
  for (const bookmark of tool.bookmarks) {
    const saved = byId.get(bookmark.id);
    if (saved && typeof saved.name === 'string' && saved.name) bookmark.name = saved.name;
  }
}

function closeDialog() {
  dialog?.remove();
  dialog = null;
}

function openEditor(bookmark) {
  if (!bookmark) return;
  closeDialog();

  dialog = document.createElement('div');
  dialog.id = 'bookmark-edit-backdrop';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'bookmark-edit-title');
  dialog.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.72);z-index:5600;display:flex;align-items:center;justify-content:center;padding:16px;';

  const panel = document.createElement('div');
  panel.style.cssText = 'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:16px;width:min(360px,100%);display:flex;flex-direction:column;gap:8px;';

  const title = document.createElement('h2');
  title.id = 'bookmark-edit-title';
  title.textContent = EDIT_BOOKMARK_LABEL;
  title.style.cssText = 'margin:0;font-size:16px;';

  const nameLabel = document.createElement('label');
  nameLabel.htmlFor = 'bookmark-edit-name';
  nameLabel.textContent = 'Name';

  const nameInput = document.createElement('input');
  nameInput.id = 'bookmark-edit-name';
  nameInput.type = 'text';
  nameInput.value = bookmark.name || '';
  nameInput.title = 'Name to appear in the list';
  nameInput.style.cssText = 'min-height:44px;padding:8px;background:#020617;color:#e2e8f0;border:1px solid #475569;border-radius:6px;';

  const placeLabel = document.createElement('div');
  placeLabel.textContent = 'Place';

  const placeText = document.createElement('div');
  placeText.id = 'bookmark-edit-place';
  placeText.textContent = formatBookmarkPlace(bookmark);
  placeText.style.cssText = 'font-size:12px;color:#94a3b8;';

  const note = document.createElement('p');
  note.style.cssText = 'margin:0;font-size:11px;color:#94a3b8;';
  note.textContent = 'Desktop menu labels are not stored on these bookmarks.';

  const status = document.createElement('div');
  status.id = 'bookmark-edit-status';
  status.setAttribute('role', 'status');
  status.style.cssText = 'font-size:12px;color:#fca5a5;min-height:16px;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;';

  const save = document.createElement('button');
  save.type = 'button';
  save.id = 'bookmark-edit-save';
  save.className = 'tool-btn';
  save.textContent = 'Save';
  save.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'bookmark-edit-cancel';
  cancel.className = 'tool-btn';
  cancel.textContent = 'Cancel';
  cancel.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  save.addEventListener('click', () => {
    const result = renameBookmark(bookmark, nameInput.value);
    if (!result.ok) {
      status.textContent = result.error;
      nameInput.focus();
      return;
    }
    const stored = readStoredBookmarks();
    const match = stored.find((item) => item && item.id === bookmark.id);
    if (match) match.name = result.name;
    else stored.push({ ...bookmark, name: result.name });
    writeStoredBookmarks(stored);
    if (activeTool) {
      mergeStoredNames(activeTool);
      activeTool.saveToStorage();
      activeTool.render();
    } else {
      const host = document.getElementById('bookmarks-tool-container');
      const names = host?.querySelectorAll('.bookmark-name') || [];
      const index = stored.findIndex((item) => item && item.id === bookmark.id);
      if (index >= 0 && names[index]) names[index].textContent = result.name;
      addStorageEditButtons();
    }
    closeDialog();
  });
  cancel.addEventListener('click', closeDialog);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDialog();
  });

  actions.appendChild(save);
  actions.appendChild(cancel);
  panel.appendChild(title);
  panel.appendChild(nameLabel);
  panel.appendChild(nameInput);
  panel.appendChild(placeLabel);
  panel.appendChild(placeText);
  panel.appendChild(note);
  panel.appendChild(status);
  panel.appendChild(actions);
  dialog.appendChild(panel);
  document.body.appendChild(dialog);
  nameInput.focus();
  nameInput.select();
}

function addEditButtons(tool) {
  const host = tool?.container || document.getElementById('bookmarks-tool-container');
  if (!host) return;
  const items = host.querySelectorAll('.bookmark-list-item');
  items.forEach((item, index) => {
    if (item.querySelector('.bookmark-edit-btn')) return;
    const bookmark = tool.bookmarks[index];
    if (!bookmark) return;
    const actions = item.querySelector('.bookmark-delete-btn')?.parentElement;
    if (!actions) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bookmark-edit-btn';
    button.textContent = 'Edit';
    button.title = EDIT_BOOKMARK_LABEL;
    button.setAttribute('aria-label', `${EDIT_BOOKMARK_LABEL}: ${bookmark.name || 'bookmark'}`);
    button.style.cssText = 'min-width:44px;min-height:44px;padding:0 8px;';
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openEditor(bookmark);
    });
    actions.insertBefore(button, actions.firstChild);
  });
}

function addStorageEditButtons() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return;
  const stored = readStoredBookmarks();
  const items = host.querySelectorAll('.bookmark-list-item');
  items.forEach((item, index) => {
    if (item.querySelector('.bookmark-edit-btn')) return;
    const bookmark = stored[index];
    if (!bookmark) return;
    const actions = item.querySelector('.bookmark-delete-btn')?.parentElement;
    if (!actions) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bookmark-edit-btn';
    button.textContent = 'Edit';
    button.title = EDIT_BOOKMARK_LABEL;
    button.setAttribute('aria-label', `${EDIT_BOOKMARK_LABEL}: ${bookmark.name || 'bookmark'}`);
    button.style.cssText = 'min-width:44px;min-height:44px;padding:0 8px;';
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const latest = readStoredBookmarks()[index] || bookmark;
      openEditor(latest);
    });
    actions.insertBefore(button, actions.firstChild);
  });
}

function patchRender() {
  if (BookmarksTool.prototype._jsmarsBookmarkEdit) return;
  BookmarksTool.prototype._jsmarsBookmarkEdit = true;
  const originalRender = BookmarksTool.prototype.render;
  const originalSave = BookmarksTool.prototype.saveToStorage;
  const originalLoad = BookmarksTool.prototype.loadFromStorage;
  BookmarksTool.prototype.loadFromStorage = function loadWithEdit() {
    activeTool = this;
    originalLoad.call(this);
    mergeStoredNames(this);
  };
  BookmarksTool.prototype.saveToStorage = function saveWithEdit() {
    activeTool = this;
    mergeStoredNames(this);
    originalSave.call(this);
  };
  BookmarksTool.prototype.render = function renderWithEdit() {
    activeTool = this;
    mergeStoredNames(this);
    originalRender.call(this);
    addEditButtons(this);
  };
}

/**
 * @returns {{detach: Function}|null}
 */
let installed = false;

export function installBookmarkEdit() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (!document.getElementById('bookmarks-tool-container')) return null;
  if (installed) return null;
  installed = true;
  patchRender();
  const host = document.getElementById('bookmarks-tool-container');
  if (activeTool) addEditButtons(activeTool);
  else addStorageEditButtons();
  const observer = new MutationObserver(() => {
    if (activeTool) addEditButtons(activeTool);
    else addStorageEditButtons();
  });
  observer.observe(host, { childList: true, subtree: true });
  return {
    detach() {
      observer.disconnect();
      closeDialog();
      host.querySelectorAll('.bookmark-edit-btn').forEach((button) => button.remove());
    }
  };
}

export function scheduleBookmarkEdit() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    installBookmarkEdit();
  };
  patchRender();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
