/**
 * Desktop Places bookmarks the current place with Ctrl+P.
 * The same shortcut opens the saved-view name prompt.
 */

/**
 * @param {KeyboardEvent|{ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, key?: string, target?: {tagName?: string, isContentEditable?: boolean}}} event
 * @returns {boolean}
 */
export function isBookmarkShortcut(event) {
  if (!event) return false;
  const ctrl = Boolean(event.ctrlKey || event.metaKey);
  const key = String(event.key || '').toLowerCase();
  if (!ctrl || event.shiftKey || key !== 'p') return false;
  const tag = event.target?.tagName ? String(event.target.tagName).toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
  if (event.target?.isContentEditable) return false;
  return true;
}

/**
 * Open the existing Save prompt for the current map view.
 * @returns {boolean}
 */
export function bookmarkCurrentPlace() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return false;
  const save = [...host.querySelectorAll('button')].find((button) => (button.textContent || '').trim() === 'Save');
  if (!save) return false;
  save.click();
  return true;
}

let installed = false;

function onKeyDown(event) {
  if (!isBookmarkShortcut(event)) return;
  event.preventDefault();
  bookmarkCurrentPlace();
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkShortcut() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (installed) return null;
  installed = true;
  document.addEventListener('keydown', onKeyDown);
  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      installed = false;
    }
  };
}

export function scheduleBookmarkShortcut() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => installBookmarkShortcut();
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
