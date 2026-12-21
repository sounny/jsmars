/**
 * Desktop Layer Manager rename.
 * Rename stores a custom name for an active layer. A blank name restores the
 * default layer name. Custom names are shown as text.
 */

export const LAYER_RENAME_KEY = 'jsmars.layerNames';
export const LAYER_RENAME_TITLE = 'Change Layer Name';
export const LAYER_RENAME_PROMPT = 'Enter the new name (set to blank to return to the default layer name).';

/**
 * @param {string} value
 * @returns {string}
 */
export function normalizeLayerName(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * @param {string} defaultName
 * @param {string} customName
 * @returns {string}
 */
export function resolveLayerName(defaultName, customName) {
  const custom = normalizeLayerName(customName);
  return custom || String(defaultName || '');
}

/**
 * @param {Storage} [storage]
 * @returns {Record<string, string>}
 */
export function readLayerNames(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return {};
  try {
    const parsed = JSON.parse(storage.getItem(LAYER_RENAME_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const names = {};
    for (const [id, value] of Object.entries(parsed)) {
      const name = normalizeLayerName(value);
      if (id && name) names[id] = name;
    }
    return names;
  } catch (err) {
    return {};
  }
}

/**
 * @param {string} id
 * @param {string} name
 * @param {Storage} [storage]
 */
export function writeLayerName(id, name, storage = globalThis.localStorage) {
  if (!id || !storage || typeof storage.setItem !== 'function') return;
  const names = readLayerNames(storage);
  const custom = normalizeLayerName(name);
  if (!custom) delete names[id];
  else names[id] = custom;
  storage.setItem(LAYER_RENAME_KEY, JSON.stringify(names));
}

let dialog = null;
let applying = false;

function closeDialog() {
  dialog?.remove();
  dialog = null;
}

function defaultNameFor(row) {
  if (row.dataset.defaultLayerName) return row.dataset.defaultLayerName;
  const title = row.querySelector('.layer-item-title');
  const current = title?.textContent || '';
  row.dataset.defaultLayerName = current;
  return current;
}

function applyLayerNames() {
  const host = document.getElementById('layer-list');
  if (!host) return;
  const names = readLayerNames();
  host.querySelectorAll('.layer-item-container[data-layer-id]').forEach((row) => {
    const id = row.dataset.layerId;
    const title = row.querySelector('.layer-item-title');
    if (!id || !title) return;
    const fallback = defaultNameFor(row);
    title.textContent = resolveLayerName(fallback, names[id] || '');
    if (!row.querySelector('.layer-rename-btn')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'layer-action-btn layer-rename-btn';
      button.textContent = 'Rename';
      button.title = 'Rename';
      button.setAttribute('aria-label', `Rename layer ${fallback}`);
      button.style.cssText = 'min-width:44px;min-height:44px;width:auto;height:auto;padding:0 8px;';
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        openRenameDialog(id, fallback, title.textContent);
      });
      const actions = row.querySelector('.layer-item-actions');
      if (actions) actions.appendChild(button);
      else row.appendChild(button);
    }
  });
}

function openRenameDialog(id, defaultName, currentName) {
  closeDialog();
  dialog = document.createElement('div');
  dialog.id = 'layer-rename-backdrop';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'layer-rename-title');
  dialog.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.72);z-index:5600;display:flex;align-items:center;justify-content:center;padding:16px;';

  const panel = document.createElement('div');
  panel.style.cssText = 'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:16px;width:min(360px,100%);display:flex;flex-direction:column;gap:8px;';

  const title = document.createElement('h2');
  title.id = 'layer-rename-title';
  title.textContent = LAYER_RENAME_TITLE;
  title.style.cssText = 'margin:0;font-size:16px;';

  const prompt = document.createElement('p');
  prompt.id = 'layer-rename-prompt';
  prompt.textContent = LAYER_RENAME_PROMPT;
  prompt.style.cssText = 'margin:0;font-size:13px;color:#cbd5e1;';

  const input = document.createElement('input');
  input.id = 'layer-rename-input';
  input.type = 'text';
  input.value = currentName || defaultName || '';
  input.setAttribute('aria-label', LAYER_RENAME_TITLE);
  input.style.cssText = 'min-height:44px;padding:8px;background:#020617;color:#e2e8f0;border:1px solid #475569;border-radius:6px;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;';

  const save = document.createElement('button');
  save.type = 'button';
  save.id = 'layer-rename-save';
  save.className = 'tool-btn';
  save.textContent = 'OK';
  save.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'layer-rename-cancel';
  cancel.className = 'tool-btn';
  cancel.textContent = 'Cancel';
  cancel.style.cssText = 'min-width:44px;min-height:44px;flex:1;';

  const commit = () => {
    writeLayerName(id, input.value);
    closeDialog();
    applyLayerNames();
  };

  save.addEventListener('click', commit);
  cancel.addEventListener('click', closeDialog);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') commit();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDialog();
  });

  actions.appendChild(save);
  actions.appendChild(cancel);
  panel.appendChild(title);
  panel.appendChild(prompt);
  panel.appendChild(input);
  panel.appendChild(actions);
  dialog.appendChild(panel);
  document.body.appendChild(dialog);
  input.focus();
  input.select();
}

let installed = false;

/**
 * @returns {{detach: Function}|null}
 */
export function installLayerRename() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return null;
  const host = document.getElementById('layer-list');
  if (!host || installed) return null;
  installed = true;

  const observer = new MutationObserver(() => {
    if (applying) return;
    applying = true;
    observer.disconnect();
    try {
      applyLayerNames();
    } finally {
      applying = false;
      observer.observe(host, { childList: true, subtree: true });
    }
  });
  applyLayerNames();
  observer.observe(host, { childList: true, subtree: true });

  return {
    detach() {
      observer.disconnect();
      closeDialog();
      installed = false;
    }
  };
}

export function scheduleLayerRename() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    if (document.getElementById('layer-list')) installLayerRename();
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
  setTimeout(run, 50);
}
