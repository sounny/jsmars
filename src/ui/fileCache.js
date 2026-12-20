/**
 * Desktop Options → Manage File Cache.
 * Reports the browser Cache Storage size in megabytes, the same 2^20-byte
 * units the desktop dialog uses, and CLEAN deletes those cache files.
 * Saved settings in localStorage are left in place.
 */

export const FILE_CACHE_LABEL = 'Manage File Cache';
export const FILE_CACHE_TOOLTIP = 'Improve disk space by deleting JMARS cache files';
export const FILE_CACHE_TITLE = 'File Cache Manager';
export const FILE_CACHE_USING = 'JSMARS is using: ';
export const FILE_CACHE_NOTE = 'Note that some disk space is always used for your settings.';
export const FILE_CACHE_CLEAN = 'CLEAN';
export const FILE_CACHE_CLEAN_TIP = 'Free up disk space by deleting JMARS cache files';
export const FILE_CACHE_OK = 'OK';

/**
 * Desktop CacheDialog reports Math.ceil(bytes / 1024 / 1024) as "{n} MB".
 * @param {number} bytes
 * @returns {string}
 */
export function formatCacheMegabytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '0 MB';
  return `${Math.ceil(n / 1024 / 1024)} MB`;
}

/**
 * @returns {Promise<number>}
 */
export async function measureCacheBytes() {
  if (typeof caches === 'undefined' || !caches.keys) return 0;
  const names = await caches.keys();
  let total = 0;
  for (const name of names) {
    const cache = await caches.open(name);
    const requests = await cache.keys();
    for (const request of requests) {
      const response = await cache.match(request);
      if (!response) continue;
      const blob = await response.clone().blob();
      total += blob.size;
    }
  }
  return total;
}

/**
 * Delete Cache Storage entries. Does not touch localStorage.
 * @returns {Promise<void>}
 */
export async function cleanFileCaches() {
  if (typeof caches === 'undefined' || !caches.keys) return;
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installFileCache(map) {
  if (!map || map._jsmarsFileCache || typeof document === 'undefined') return null;
  const about = document.querySelector('a[href="about.html"]');
  if (!about || !about.parentElement || document.getElementById('file-cache-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'file-cache-btn';
  button.textContent = FILE_CACHE_LABEL;
  button.title = FILE_CACHE_TOOLTIP;
  button.setAttribute('aria-label', FILE_CACHE_LABEL);
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const dialog = document.createElement('div');
  dialog.id = 'file-cache-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'file-cache-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:12px;width:min(460px,100%);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'file-cache-title';
  title.textContent = FILE_CACHE_TITLE;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const using = document.createElement('div');
  using.style.cssText = 'font:14px/1.4 system-ui,sans-serif;';
  const prefix = document.createElement('span');
  prefix.textContent = FILE_CACHE_USING;
  const size = document.createElement('span');
  size.id = 'file-cache-size';
  size.textContent = '';
  using.append(prefix, size);

  const note = document.createElement('p');
  note.textContent = FILE_CACHE_NOTE;
  note.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#cbd5e1;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';

  const clean = document.createElement('button');
  clean.type = 'button';
  clean.id = 'file-cache-clean';
  clean.textContent = FILE_CACHE_CLEAN;
  clean.title = FILE_CACHE_CLEAN_TIP;
  clean.disabled = true;
  clean.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const ok = document.createElement('button');
  ok.type = 'button';
  ok.id = 'file-cache-ok';
  ok.textContent = FILE_CACHE_OK;
  ok.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1d4ed8;color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  let generation = 0;

  function closeDialog() {
    generation += 1;
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  async function refreshSize() {
    const ticket = ++generation;
    clean.disabled = true;
    try {
      const bytes = await measureCacheBytes();
      if (ticket !== generation) return;
      size.textContent = formatCacheMegabytes(bytes);
    } catch {
      if (ticket !== generation) return;
      size.textContent = formatCacheMegabytes(0);
    }
    clean.disabled = false;
  }

  function openDialog() {
    size.textContent = '';
    dialog.hidden = false;
    dialog.style.display = 'flex';
    ok.focus();
    refreshSize();
  }

  clean.addEventListener('click', async () => {
    if (clean.disabled) return;
    clean.disabled = true;
    try {
      await cleanFileCaches();
    } catch {
      /* leave the measured size in place and remeasure */
    }
    await refreshSize();
  });
  ok.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeDialog();
    }
  }

  actions.append(clean, ok);
  panel.append(title, using, note, actions);
  dialog.appendChild(panel);
  about.parentElement.insertBefore(button, about.nextSibling);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsFileCache = true;

  return {
    detach() {
      generation += 1;
      document.removeEventListener('keydown', onKeyDown);
      button.remove();
      dialog.remove();
      delete map._jsmarsFileCache;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleFileCache() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installFileCache(map);
  }, 0);
}
