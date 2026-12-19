/**
 * Desktop Places → Export to CSV.
 * Web bookmarks store name, latitude, longitude, zoom, and body.
 * Labels, pixels-per-degree, and projection center are not stored here, so they are left out.
 */

export const BOOKMARK_CSV_LABEL = 'Export to CSV';
export const BOOKMARK_STORAGE_KEY = 'jmars_bookmarks';

/**
 * @param {number} lng
 * @returns {string}
 */
export function eastLongitude(lng) {
  const value = Number(lng);
  if (!Number.isFinite(value)) return '';
  let east = value;
  if (east < 0 || east >= 360) {
    east = ((east % 360) + 360) % 360;
  }
  if (east === 360) east = 0;
  return String(east);
}

/**
 * @param {unknown} value
 * @returns {string}
 */
export function csvCell(value) {
  const text = value == null ? '' : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/**
 * @param {Array<object>} bookmarks
 * @returns {string}
 */
export function bookmarksToCsv(bookmarks) {
  const rows = [['longitude', 'latitude', 'Name', 'zoom', 'body']];
  for (const bookmark of Array.isArray(bookmarks) ? bookmarks : []) {
    if (!bookmark) continue;
    const lat = Number(bookmark.lat);
    const lon = eastLongitude(bookmark.lng);
    if (!Number.isFinite(lat) || lon === '') continue;
    rows.push([
      lon,
      String(lat),
      bookmark.name || '',
      bookmark.zoom == null ? '' : String(bookmark.zoom),
      bookmark.body || ''
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(',')).join('\n') + '\n';
}

/**
 * @param {Storage} [storage]
 * @returns {Array<object>}
 */
export function readStoredBookmarks(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return [];
  try {
    const parsed = JSON.parse(storage.getItem(BOOKMARK_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function downloadCsv(text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `jmars_bookmarks_${Date.now()}.csv`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function ensureButton() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return null;
  let wrap = document.getElementById('bookmark-csv-export');
  if (wrap && wrap.previousElementSibling === host) return wrap;

  wrap = document.createElement('div');
  wrap.id = 'bookmark-csv-export';
  wrap.style.cssText = 'margin-top:6px;';

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'bookmark-csv-btn';
  button.className = 'tool-btn';
  button.textContent = BOOKMARK_CSV_LABEL;
  button.setAttribute('aria-label', 'Export bookmarks to CSV');
  button.style.cssText = 'min-width:44px;min-height:44px;width:100%;';

  const note = document.createElement('p');
  note.id = 'bookmark-csv-note';
  note.style.cssText = 'margin:4px 0 0;font-size:11px;color:#94a3b8;';
  note.textContent = 'CSV columns are east longitude, latitude, name, zoom, and body.';

  const status = document.createElement('div');
  status.id = 'bookmark-csv-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'font-size:11px;color:#94a3b8;margin-top:2px;';

  button.addEventListener('click', () => {
    const bookmarks = readStoredBookmarks();
    if (!bookmarks.length) {
      status.textContent = 'No bookmarks to export.';
      return;
    }
    downloadCsv(bookmarksToCsv(bookmarks));
    status.textContent = `Exported ${bookmarks.length} bookmarks.`;
  });

  wrap.appendChild(button);
  wrap.appendChild(note);
  wrap.appendChild(status);
  host.insertAdjacentElement('afterend', wrap);
  return wrap;
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkCsvExport() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (document.getElementById('bookmark-csv-btn')) return null;
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return null;

  ensureButton();
  const observer = new MutationObserver(() => {
    ensureButton();
  });
  observer.observe(host.parentElement || host, { childList: true });

  return {
    detach() {
      observer.disconnect();
      document.getElementById('bookmark-csv-export')?.remove();
    }
  };
}

export function scheduleBookmarkCsvExport() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('bookmarks-tool-container')) installBookmarkCsvExport();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
