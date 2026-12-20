/**
 * Desktop Places → Search Bookmarked Places.
 * Filters the saved-views list by bookmark name, body, or coordinates.
 */

export const BOOKMARK_SEARCH_LABEL = 'Search Bookmarked Places';

/**
 * @param {string} haystack
 * @param {string} query
 * @returns {boolean}
 */
export function bookmarkMatches(haystack, query) {
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!needle) return true;
  return String(haystack || '').toLowerCase().includes(needle);
}

function applyFilter(query) {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return 0;
  let shown = 0;
  host.querySelectorAll('.bookmark-list-item').forEach((item) => {
    const text = item.textContent || '';
    const match = bookmarkMatches(text, query);
    item.hidden = !match;
    item.style.display = match ? '' : 'none';
    if (match) shown += 1;
  });
  return shown;
}

function ensureSearch() {
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return null;
  let wrap = document.getElementById('bookmark-search');
  if (wrap && wrap.nextElementSibling === host) return wrap;

  wrap = document.createElement('div');
  wrap.id = 'bookmark-search';
  wrap.style.cssText = 'margin:6px 0;';

  const label = document.createElement('label');
  label.htmlFor = 'bookmark-search-input';
  label.textContent = BOOKMARK_SEARCH_LABEL;
  label.style.cssText = 'display:block;font-size:12px;color:#e2e8f0;margin-bottom:4px;';

  const input = document.createElement('input');
  input.id = 'bookmark-search-input';
  input.type = 'search';
  input.placeholder = 'Name, body, or coordinates';
  input.setAttribute('aria-label', BOOKMARK_SEARCH_LABEL);
  input.style.cssText = 'width:100%;min-height:44px;box-sizing:border-box;padding:8px;background:#020617;color:#e2e8f0;border:1px solid #475569;border-radius:6px;';

  const status = document.createElement('div');
  status.id = 'bookmark-search-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'font-size:11px;color:#94a3b8;margin-top:2px;';

  const refresh = () => {
    const shown = applyFilter(input.value);
    const total = host.querySelectorAll('.bookmark-list-item').length;
    if (!input.value.trim()) {
      status.textContent = total ? `${total} bookmarks` : 'No bookmarks to search.';
    } else {
      status.textContent = shown ? `${shown} matching bookmarks` : 'No bookmarked places match.';
    }
  };

  input.addEventListener('input', refresh);
  wrap.appendChild(label);
  wrap.appendChild(input);
  wrap.appendChild(status);
  host.insertAdjacentElement('beforebegin', wrap);
  refresh();
  return wrap;
}

/**
 * @returns {{detach: Function}|null}
 */
export function installBookmarkSearch() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  if (document.getElementById('bookmark-search-input')) return null;
  const host = document.getElementById('bookmarks-tool-container');
  if (!host) return null;

  ensureSearch();
  const observer = new MutationObserver(() => {
    const input = document.getElementById('bookmark-search-input');
    if (!input) return;
    const shown = applyFilter(input.value);
    const status = document.getElementById('bookmark-search-status');
    const total = host.querySelectorAll('.bookmark-list-item').length;
    if (!status) return;
    if (!input.value.trim()) status.textContent = total ? `${total} bookmarks` : 'No bookmarks to search.';
    else status.textContent = shown ? `${shown} matching bookmarks` : 'No bookmarked places match.';
  });
  observer.observe(host, { childList: true, subtree: true });

  return {
    detach() {
      observer.disconnect();
      document.getElementById('bookmark-search')?.remove();
    }
  };
}

export function scheduleBookmarkSearch() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('bookmarks-tool-container')) installBookmarkSearch();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
