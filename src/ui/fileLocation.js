/**
 * Desktop Options → Set Default File Location.
 * The browser chooses the download folder. JSMARS remembers the last
 * folder name and adds it to the start of files saved from this page.
 */

export const FILE_LOCATION_TITLE = 'Select Default File Location';
export const FILE_LOCATION_LABEL = 'Set Default File Location';
export const FILE_LOCATION_NOTE = 'The browser chooses the download folder. Only the last folder name is kept, and it is added to the start of files saved from this page.';
export const FILE_LOCATION_STORAGE_KEY = 'jsmars.fileLocation';
export const FILE_LOCATION_PICKER_UNAVAILABLE = 'This browser cannot choose a folder. Type a name instead.';

/**
 * Keep the last path segment and drop characters that are unsafe in a file name.
 * @param {string} value
 * @returns {string}
 */
export function fileLocationPrefix(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  const segment = trimmed.split(/[/\\]/).filter(Boolean).pop() || '';
  const cleaned = segment.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, 80).replace(/^[-.\s]+|[-.\s]+$/g, '');
}

/**
 * @param {string} prefix
 * @param {string} filename
 * @returns {string}
 */
export function downloadNameWithLocation(prefix, filename) {
  const safe = fileLocationPrefix(prefix);
  const name = typeof filename === 'string' && filename.trim() ? filename.trim() : 'download';
  if (!safe || name === safe || name.startsWith(`${safe}-`)) return name;
  return `${safe}-${name}`;
}

function readLocation() {
  try {
    return fileLocationPrefix(globalThis.localStorage?.getItem(FILE_LOCATION_STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

function writeLocation(value) {
  try {
    globalThis.localStorage?.setItem(FILE_LOCATION_STORAGE_KEY, fileLocationPrefix(value));
  } catch {
    /* private mode or a blocked store */
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installFileLocation(map) {
  if (!map || map._jsmarsFileLocation || typeof document === 'undefined') return null;
  const container = document.querySelector('.map-options-container');
  if (!container || document.getElementById('file-location-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'file-location-btn';
  button.className = 'tool-btn';
  button.textContent = FILE_LOCATION_LABEL;
  button.title = 'Remember a folder name for files saved from this page';
  button.setAttribute('aria-label', FILE_LOCATION_LABEL);
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-top:8px;padding:0 12px;';

  const dialog = document.createElement('div');
  dialog.id = 'file-location-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'file-location-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(460px,100%);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'file-location-title';
  title.textContent = FILE_LOCATION_TITLE;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const note = document.createElement('p');
  note.id = 'file-location-note';
  note.textContent = FILE_LOCATION_NOTE;
  note.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#cbd5e1;';

  const field = document.createElement('input');
  field.type = 'text';
  field.id = 'file-location-input';
  field.setAttribute('aria-label', 'Folder name');
  field.autocomplete = 'off';
  field.style.cssText = 'min-height:44px;padding:0 10px;border:1px solid #334155;border-radius:4px;background:#020617;color:#e2e8f0;font:14px/1 system-ui,sans-serif;';

  const status = document.createElement('p');
  status.id = 'file-location-status';
  status.style.cssText = 'margin:0;min-height:1.2em;font:13px/1.4 system-ui,sans-serif;color:#fbbf24;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;';

  const pick = document.createElement('button');
  pick.type = 'button';
  pick.id = 'file-location-pick';
  pick.textContent = 'SELECT DIRECTORY';
  const ok = document.createElement('button');
  ok.type = 'button';
  ok.id = 'file-location-ok';
  ok.textContent = 'OK';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'file-location-cancel';
  cancel.textContent = 'CANCEL';
  for (const item of [pick, ok, cancel]) {
    item.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';
  }
  ok.style.background = '#1d4ed8';
  ok.style.color = '#fff';

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openDialog() {
    field.value = readLocation();
    status.textContent = '';
    dialog.hidden = false;
    dialog.style.display = 'flex';
    field.focus();
  }

  pick.addEventListener('click', async () => {
    if (typeof globalThis.showDirectoryPicker !== 'function') {
      status.textContent = FILE_LOCATION_PICKER_UNAVAILABLE;
      return;
    }
    try {
      const directory = await globalThis.showDirectoryPicker();
      field.value = directory?.name || '';
      status.textContent = '';
    } catch (error) {
      if (error?.name !== 'AbortError') status.textContent = FILE_LOCATION_PICKER_UNAVAILABLE;
    }
  });

  ok.addEventListener('click', () => {
    writeLocation(field.value);
    closeDialog();
  });
  cancel.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeDialog();
    }
  }

  function onClick(event) {
    const link = event.target?.closest?.('a[download]');
    if (!link) return;
    const prefix = readLocation();
    if (!prefix) return;
    const current = link.getAttribute('download');
    link.setAttribute('download', downloadNameWithLocation(prefix, current));
  }

  actions.append(pick, ok, cancel);
  panel.append(title, note, field, status, actions);
  dialog.appendChild(panel);
  container.appendChild(button);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsFileLocation = true;

  return {
    detach() {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown);
      button.remove();
      dialog.remove();
      delete map._jsmarsFileLocation;
    }
  };
}

/**
 * Queue the dialog until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleFileLocation() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installFileLocation(map);
  }, 0);
}
