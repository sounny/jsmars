/**
 * Desktop Places shows a tooltip for each bookmark.
 * The web tooltip lists the saved location, zoom, and body, then says to click
 * to go to that place. Bookmark names stay text.
 */

/**
 * @param {object} bookmark
 * @returns {string}
 */
export function formatBookmarkTooltip(bookmark) {
  if (!bookmark || typeof bookmark !== 'object') return 'Click to go to this place';
  const lines = [];
  const lat = Number(bookmark.lat);
  const lng = Number(bookmark.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    lines.push(`Location: ${lat.toFixed(3)}°, ${lng.toFixed(3)}°`);
  }
  const zoom = Number(bookmark.zoom);
  if (Number.isFinite(zoom)) lines.push(`Zoom: ${zoom}`);
  if (bookmark.body) lines.push(`Body: ${String(bookmark.body)}`);
  if (bookmark.name) lines.push(`Name: ${String(bookmark.name)}`);
  lines.push('Click to go to this place');
  return lines.join('\n');
}

function readBookmarks() {
  try {
    const parsed = JSON.parse(localStorage.getItem('jmars_bookmarks') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

let applying = false;

function applyBookmarkTooltips() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return;
  const bookmarks = readBookmarks();
  const rows = [...host.querySelectorAll('.bookmark-list-item')];
  rows.forEach((row, index) => {
    const bookmark = bookmarks[index];
    if (!bookmark) return;
    const tip = formatBookmarkTooltip(bookmark);
    row.title = tip;
    const info = row.querySelector('.bookmark-info');
    if (info) info.title = tip;
  });
}

let installed = false;

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkTooltip() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  const host = document.getElementById('bookmarks-tool-container');
  if (!host || installed) return null;
  installed = true;

  const observer = new MutationObserver(() => {
    if (applying) return;
    applying = true;
    observer.disconnect();
    try {
      applyBookmarkTooltips();
    } finally {
      applying = false;
      observer.observe(host, { childList: true, subtree: true });
    }
  });
  applyBookmarkTooltips();
  observer.observe(host, { childList: true, subtree: true });

  return {
    detach() {
      observer.disconnect();
      installed = false;
    }
  };
}

export function scheduleBookmarkTooltip() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('bookmarks-tool-container')) installBookmarkTooltip();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
  setTimeout(run, 250);
}
