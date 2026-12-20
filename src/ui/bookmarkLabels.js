/**
 * Desktop Places labels.
 * A bookmark can carry a comma-separated label list, and the saved-views list
 * groups labeled bookmarks under those labels. Unlabeled bookmarks stay at the end.
 */

export const BOOKMARK_LABELS_KEY = 'jsmars.bookmarkLabels';
export const BOOKMARK_LABELS_TITLE = 'Labels';

/**
 * @param {string} text
 * @returns {string[]}
 */
export function parseBookmarkLabels(text) {
  if (typeof text !== 'string') return [];
  const seen = new Set();
  const labels = [];
  for (const part of text.split(',')) {
    const label = part.trim();
    if (!label || seen.has(label)) continue;
    seen.add(label);
    labels.push(label);
  }
  return labels;
}

/**
 * @param {string[]} labels
 * @returns {string}
 */
export function formatBookmarkLabels(labels) {
  return Array.isArray(labels) ? labels.filter(Boolean).join(', ') : '';
}

/**
 * @param {Storage} [storage]
 * @returns {Record<string, string[]>}
 */
export function readBookmarkLabels(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return {};
  try {
    const parsed = JSON.parse(storage.getItem(BOOKMARK_LABELS_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

/**
 * @param {string} id
 * @param {string[]} labels
 * @param {Storage} [storage]
 */
export function writeBookmarkLabels(id, labels, storage = globalThis.localStorage) {
  if (!id || !storage || typeof storage.setItem !== 'function') return;
  const all = readBookmarkLabels(storage);
  if (!labels.length) delete all[id];
  else all[id] = labels;
  storage.setItem(BOOKMARK_LABELS_KEY, JSON.stringify(all));
}

function readBookmarks() {
  try {
    const parsed = JSON.parse(localStorage.getItem('jmars_bookmarks') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

let dialog = null;
let grouping = false;

function closeDialog() {
  dialog?.remove();
  dialog = null;
}

function openLabelsEditor(bookmark) {
  if (!bookmark?.id) return;
  closeDialog();
  const current = readBookmarkLabels()[bookmark.id] || [];

  dialog = document.createElement('div');
  dialog.id = 'bookmark-labels-backdrop';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'bookmark-labels-title');
  dialog.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.72);z-index:5600;display:flex;align-items:center;justify-content:center;padding:16px;';

  const panel = document.createElement('div');
  panel.style.cssText = 'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:16px;width:min(360px,100%);display:flex;flex-direction:column;gap:8px;';

  const title = document.createElement('h2');
  title.id = 'bookmark-labels-title';
  title.textContent = BOOKMARK_LABELS_TITLE;
  title.style.cssText = 'margin:0;font-size:16px;';

  const name = document.createElement('div');
  name.id = 'bookmark-labels-name';
  name.textContent = bookmark.name || 'Bookmark';
  name.style.cssText = 'font-size:12px;color:#94a3b8;';

  const label = document.createElement('label');
  label.htmlFor = 'bookmark-labels-input';
  label.textContent = 'Labels';

  const input = document.createElement('input');
  input.id = 'bookmark-labels-input';
  input.type = 'text';
  input.value = formatBookmarkLabels(current);
  input.title = 'Comma-separated list of labels this bookmark should appear in';
  input.style.cssText = 'min-height:44px;padding:8px;background:#020617;color:#e2e8f0;border:1px solid #475569;border-radius:6px;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;';

  const save = document.createElement('button');
  save.type = 'button';
  save.id = 'bookmark-labels-save';
  save.className = 'tool-btn';
  save.textContent = 'Save';
  save.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'bookmark-labels-cancel';
  cancel.className = 'tool-btn';
  cancel.textContent = 'Cancel';
  cancel.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  save.addEventListener('click', () => {
    writeBookmarkLabels(bookmark.id, parseBookmarkLabels(input.value));
    closeDialog();
    groupBookmarkList();
  });
  cancel.addEventListener('click', closeDialog);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDialog();
  });

  actions.appendChild(save);
  actions.appendChild(cancel);
  panel.appendChild(title);
  panel.appendChild(name);
  panel.appendChild(label);
  panel.appendChild(input);
  panel.appendChild(actions);
  dialog.appendChild(panel);
  document.body.appendChild(dialog);
  input.focus();
  input.select();
}

function addLabelButtons() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return;
  const bookmarks = readBookmarks();
  const labels = readBookmarkLabels();
  const items = [...host.querySelectorAll('.bookmark-list-item:not(.bookmark-label-clone)')];
  const fresh = items.length === bookmarks.length && items.every((item) => !item.dataset.bookmarkId);
  items.forEach((item, index) => {
    const bookmark = fresh
      ? bookmarks[index]
      : bookmarks.find((entry) => entry?.id === item.dataset.bookmarkId);
    if (!bookmark) return;
    if (fresh) item.dataset.bookmarkId = bookmark.id || '';
    let button = item.querySelector('.bookmark-labels-btn');
    if (!button) {
      const actions = item.querySelector('.bookmark-delete-btn')?.parentElement;
      if (!actions) return;
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'bookmark-labels-btn';
      button.textContent = 'Labels';
      button.title = 'Comma-separated list of labels this bookmark should appear in';
      button.style.cssText = 'min-width:44px;min-height:44px;padding:0 8px;';
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        const latest = readBookmarks().find((entry) => entry?.id === item.dataset.bookmarkId) || bookmark;
        openLabelsEditor(latest);
      });
      actions.insertBefore(button, actions.firstChild);
    }
    button.setAttribute('aria-label', `Labels: ${bookmark.name || 'bookmark'}`);
    let badge = item.querySelector('.bookmark-labels-text');
    const text = formatBookmarkLabels(labels[item.dataset.bookmarkId] || []);
    if (text) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'bookmark-labels-text';
        badge.style.cssText = 'display:block;font-size:11px;color:#94a3b8;';
        item.querySelector('.bookmark-title-group')?.appendChild(badge);
      }
      badge.textContent = text;
    } else if (badge) {
      badge.remove();
    }
  });
}

function cloneBookmarkItem(item) {
  const clone = item.cloneNode(true);
  clone.classList.add('bookmark-label-clone');
  clone.querySelector('.bookmark-info')?.addEventListener('click', () => {
    item.querySelector('.bookmark-info')?.click();
  });
  clone.querySelector('.bookmark-delete-btn')?.addEventListener('click', (event) => {
    event.stopPropagation();
    item.querySelector('.bookmark-delete-btn')?.click();
  });
  clone.querySelector('.bookmark-labels-btn')?.addEventListener('click', (event) => {
    event.stopPropagation();
    item.querySelector('.bookmark-labels-btn')?.click();
  });
  return clone;
}

function groupBookmarkList() {
  const host = document.getElementById('bookmarks-tool-container');
  const list = host?.querySelector('.bookmark-card-list');
  if (!list || grouping) return;
  grouping = true;
  try {
    addLabelButtons();
    const labels = readBookmarkLabels();
    list.querySelectorAll('.bookmark-label-clone').forEach((node) => node.remove());
    const items = [...list.querySelectorAll('.bookmark-list-item')];
    list.querySelectorAll('.bookmark-label-group').forEach((node) => node.remove());

    const groups = new Map();
    const unlabeled = [];
    for (const item of items) {
      const itemLabels = labels[item.dataset.bookmarkId] || [];
      if (!itemLabels.length) {
        unlabeled.push(item);
        continue;
      }
      itemLabels.forEach((label, labelIndex) => {
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(labelIndex === 0 ? item : cloneBookmarkItem(item));
      });
    }

    const ordered = [...groups.keys()].sort((a, b) => a.localeCompare(b));
    for (const label of ordered) {
      const heading = document.createElement('div');
      heading.className = 'bookmark-label-group';
      heading.textContent = label;
      heading.style.cssText = 'font-size:11px;font-weight:600;color:#cbd5e1;margin:8px 0 4px;';
      list.appendChild(heading);
      for (const item of groups.get(label)) list.appendChild(item);
    }
    for (const item of unlabeled) list.appendChild(item);
  } finally {
    grouping = false;
  }
}

let installed = false;

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkLabels() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  const host = document.getElementById('bookmarks-tool-container');
  if (!host || installed) return null;
  installed = true;

  const observer = new MutationObserver(() => {
    if (grouping) return;
    observer.disconnect();
    groupBookmarkList();
    observer.observe(host, { childList: true, subtree: true });
  });
  groupBookmarkList();
  observer.observe(host, { childList: true, subtree: true });

  return {
    detach() {
      observer.disconnect();
      closeDialog();
      installed = false;
    }
  };
}

export function scheduleBookmarkLabels() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('bookmarks-tool-container')) installBookmarkLabels();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
