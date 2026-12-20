/**
 * Desktop File → Save Layers... and Load Layers...
 * Desktop .jlf files are Java serialization. This writes and reads a JSON
 * layer list instead, and says so. Layers are stored bottom to top.
 */

import { jmarsState } from '../jmars-state.js';

export const LAYER_FILE_FORMAT = 'jsmars-layers';
export const LAYER_FILE_VERSION = 1;
export const LAYER_FILE_NAME = 'jsmars-layers.json';
export const JLF_MESSAGE = 'Desktop .jlf files are Java archives. Choose a JSMARS JSON layer list.';
export const NOT_LAYER_LIST_MESSAGE = 'This file is not a JSMARS JSON layer list. Desktop .jlf files are Java archives.';
export const EMPTY_LAYER_LIST_MESSAGE = 'The layer list is empty.';
export const MISSING_BODY_MESSAGE = 'This layer list does not name a planetary body.';
export const SAVE_LAYERS_NOTE = 'Saves a JSMARS JSON layer list. Desktop .jlf files are Java archives and are not written here.';

function clampOpacity(value) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : 1;
}

/**
 * @param {string} body
 * @param {Array<{id: string, name?: string, opacity?: number, visible?: boolean}>} layers
 */
export function buildLayerDocument(body, layers) {
  return {
    format: LAYER_FILE_FORMAT,
    version: LAYER_FILE_VERSION,
    body: String(body || '').toLowerCase(),
    layers: (layers || []).filter((layer) => layer && layer.id).map((layer) => ({
      id: String(layer.id),
      name: typeof layer.name === 'string' && layer.name ? layer.name : String(layer.id),
      opacity: clampOpacity(layer.opacity),
      visible: layer.visible !== false
    }))
  };
}

/**
 * @param {string} text
 * @param {string} [fileName]
 * @returns {{body?: string, layers?: Array, error?: string}}
 */
export function parseLayerDocument(text, fileName = '') {
  if (typeof fileName === 'string' && fileName.toLowerCase().endsWith('.jlf')) {
    return { error: JLF_MESSAGE };
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: NOT_LAYER_LIST_MESSAGE };
  }
  if (!data || data.format !== LAYER_FILE_FORMAT || data.version !== LAYER_FILE_VERSION || !Array.isArray(data.layers)) {
    return { error: NOT_LAYER_LIST_MESSAGE };
  }
  const body = typeof data.body === 'string' ? data.body.trim().toLowerCase() : '';
  if (!body) return { error: MISSING_BODY_MESSAGE };
  const layers = [];
  for (const layer of data.layers) {
    if (!layer || typeof layer.id !== 'string' || !layer.id) continue;
    layers.push({
      id: layer.id,
      name: typeof layer.name === 'string' && layer.name ? layer.name : layer.id,
      opacity: clampOpacity(layer.opacity),
      visible: layer.visible !== false
    });
  }
  if (!layers.length) return { error: EMPTY_LAYER_LIST_MESSAGE };
  return { body, layers };
}

/**
 * @param {string} fileName
 * @param {string} fileBody
 * @param {string} currentBody
 */
export function bodyMismatchMessage(fileName, fileBody, currentBody) {
  return `Error - File ${fileName} is for planetary body: ${fileBody}. The current body is: ${currentBody}.`;
}

/**
 * Keep current layers that are not being loaded, then append the file
 * layers in bottom-to-top order.
 * @param {Array} current
 * @param {Array} selected
 */
export function mergeLoadedLayers(current, selected) {
  const acceptedIds = new Set((selected || []).map((layer) => layer.id));
  const kept = (current || []).filter((layer) => layer && !acceptedIds.has(layer.id));
  return [...kept, ...(selected || [])];
}

function buttonStyle(primary) {
  return `min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:${primary ? '#1d4ed8' : '#1e293b'};color:${primary ? '#fff' : '#e2e8f0'};font:600 13px/1 system-ui,sans-serif;cursor:pointer;`;
}

function makeDialog(id, titleText) {
  const dialog = document.createElement('div');
  dialog.id = id;
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';
  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(440px,100%);max-height:min(80vh,520px);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';
  const title = document.createElement('h2');
  title.id = `${id}-title`;
  title.textContent = titleText;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';
  const list = document.createElement('div');
  list.style.cssText = 'display:flex;flex-direction:column;gap:4px;overflow:auto;';
  const status = document.createElement('p');
  status.style.cssText = 'margin:0;min-height:1.2em;font:13px/1.4 system-ui,sans-serif;color:#fbbf24;';
  panel.append(title, list, status);
  dialog.appendChild(panel);
  return { dialog, panel, list, status };
}

function openDialog(dialog) {
  dialog.hidden = false;
  dialog.style.display = 'flex';
}

function closeDialog(dialog, focus) {
  dialog.hidden = true;
  dialog.style.display = 'none';
  focus?.focus();
}

function fillChecks(list, layers, checked) {
  list.replaceChildren();
  for (const layer of layers) {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;font:14px/1.3 system-ui,sans-serif;cursor:pointer;';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = layer.id;
    box.checked = checked;
    box.style.cssText = 'width:18px;height:18px;';
    const text = document.createElement('span');
    text.textContent = layer.name || layer.id;
    label.append(box, text);
    list.appendChild(label);
  }
}

function checkedIds(list) {
  return [...list.querySelectorAll('input[type="checkbox"]:checked')].map((box) => box.value);
}

function wireSelectAll(button, list) {
  button.addEventListener('click', () => {
    const select = button.textContent === 'SELECT ALL';
    for (const box of list.querySelectorAll('input[type="checkbox"]')) box.checked = select;
    button.textContent = select ? 'UNSELECT ALL' : 'SELECT ALL';
  });
}

function catalog(map) {
  const layers = map?.availableLayers || globalThis.window?.jmars?.availableLayers || [];
  const byId = new Map();
  for (const layer of layers) {
    if (layer?.id) byId.set(layer.id, layer.name || layer.id);
  }
  return byId;
}

function downloadDocument(doc) {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = LAYER_FILE_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installLayerFiles(map) {
  if (!map || map._jsmarsLayerFiles || typeof document === 'undefined') return null;
  const sessionButton = document.getElementById('session-load-btn');
  const content = sessionButton?.closest('.accordion-content');
  if (!content || document.getElementById('layer-file-save')) return null;

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;margin-top:8px;';
  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.id = 'layer-file-save';
  saveButton.className = 'tool-btn';
  saveButton.textContent = 'Save Layers...';
  saveButton.setAttribute('aria-label', 'Save Layers');
  saveButton.style.cssText = 'flex:1;min-width:44px;min-height:44px;';
  const loadButton = document.createElement('button');
  loadButton.type = 'button';
  loadButton.id = 'layer-file-load';
  loadButton.className = 'tool-btn';
  loadButton.textContent = 'Load Layers...';
  loadButton.setAttribute('aria-label', 'Load Layers');
  loadButton.style.cssText = 'flex:1;min-width:44px;min-height:44px;';
  const input = document.createElement('input');
  input.type = 'file';
  input.id = 'layer-file-input';
  input.accept = '.json,application/json';
  input.hidden = true;

  const save = makeDialog('layer-file-save-dialog', 'Save Layers...');
  const note = document.createElement('p');
  note.id = 'layer-file-save-note';
  note.textContent = SAVE_LAYERS_NOTE;
  note.style.cssText = 'margin:0;font:12px/1.4 system-ui,sans-serif;color:#94a3b8;';
  save.panel.insertBefore(note, save.list);
  const saveAll = document.createElement('button');
  saveAll.type = 'button';
  saveAll.id = 'layer-file-save-all';
  saveAll.textContent = 'SELECT ALL';
  saveAll.style.cssText = buttonStyle(false);
  const saveOk = document.createElement('button');
  saveOk.type = 'button';
  saveOk.id = 'layer-file-save-ok';
  saveOk.textContent = 'SAVE';
  saveOk.style.cssText = buttonStyle(true);
  const saveActions = document.createElement('div');
  saveActions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';
  saveActions.append(saveAll, saveOk);
  save.panel.appendChild(saveActions);

  const load = makeDialog('layer-file-load-dialog', 'Load Layers...');
  const loadAll = document.createElement('button');
  loadAll.type = 'button';
  loadAll.id = 'layer-file-load-all';
  loadAll.textContent = 'UNSELECT ALL';
  loadAll.style.cssText = buttonStyle(false);
  const loadOk = document.createElement('button');
  loadOk.type = 'button';
  loadOk.id = 'layer-file-load-ok';
  loadOk.textContent = 'LOAD SELECTED';
  loadOk.style.cssText = buttonStyle(true);
  const loadActions = document.createElement('div');
  loadActions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';
  loadActions.append(loadAll, loadOk);
  load.panel.appendChild(loadActions);

  let loadParsed = null;

  function activeNamed() {
    const names = catalog(map);
    return (jmarsState.get('activeLayers') || []).map((layer) => ({
      ...layer,
      name: names.get(layer.id) || layer.id
    }));
  }

  function showSave() {
    const layers = [...activeNamed()].reverse();
    fillChecks(save.list, layers, false);
    saveAll.textContent = 'SELECT ALL';
    save.status.textContent = layers.length ? '' : 'No layers are loaded.';
    openDialog(save.dialog);
    saveAll.focus();
  }

  saveAll.addEventListener('click', () => {
    const select = saveAll.textContent === 'SELECT ALL';
    for (const box of save.list.querySelectorAll('input[type="checkbox"]')) box.checked = select;
    saveAll.textContent = select ? 'UNSELECT ALL' : 'SELECT ALL';
  });
  wireSelectAll(loadAll, load.list);

  saveOk.addEventListener('click', () => {
    const ids = new Set(checkedIds(save.list));
    if (!ids.size) {
      save.status.textContent = 'Select at least one layer.';
      return;
    }
    const chosen = activeNamed().filter((layer) => ids.has(layer.id));
    downloadDocument(buildLayerDocument(jmarsState.get('body'), chosen));
    closeDialog(save.dialog, saveButton);
  });

  function showLoad(parsed, fileName) {
    const current = String(jmarsState.get('body') || '').toLowerCase();
    if (parsed.body !== current) {
      loadParsed = null;
      fillChecks(load.list, [], false);
      load.status.textContent = bodyMismatchMessage(fileName, parsed.body, current);
      openDialog(load.dialog);
      return;
    }
    const names = catalog(map);
    const unknown = parsed.layers.filter((layer) => !names.has(layer.id));
    const known = parsed.layers.filter((layer) => names.has(layer.id)).map((layer) => ({
      ...layer,
      name: names.get(layer.id) || layer.name
    }));
    loadParsed = known;
    fillChecks(load.list, [...known].reverse(), true);
    loadAll.textContent = 'UNSELECT ALL';
    load.status.textContent = unknown.length
      ? `${unknown.length} layer${unknown.length === 1 ? '' : 's'} in the file are not in the catalog.`
      : '';
    openDialog(load.dialog);
    loadOk.focus();
  }

  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseLayerDocument(String(reader.result || ''), file.name);
      if (parsed.error) {
        loadParsed = null;
        fillChecks(load.list, [], false);
        load.status.textContent = parsed.error;
        openDialog(load.dialog);
        return;
      }
      showLoad(parsed, file.name);
    };
    reader.onerror = () => {
      load.status.textContent = 'Cannot read the selected file.';
      openDialog(load.dialog);
    };
    reader.readAsText(file);
  });

  loadOk.addEventListener('click', () => {
    if (!loadParsed) {
      closeDialog(load.dialog, loadButton);
      return;
    }
    const ids = new Set(checkedIds(load.list));
    const selected = loadParsed.filter((layer) => ids.has(layer.id));
    if (!selected.length) {
      load.status.textContent = 'Select at least one layer.';
      return;
    }
    jmarsState.setActiveLayers(mergeLoadedLayers(jmarsState.get('activeLayers'), selected));
    closeDialog(load.dialog, loadButton);
  });

  function onKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (!save.dialog.hidden) {
      event.preventDefault();
      closeDialog(save.dialog, saveButton);
    } else if (!load.dialog.hidden) {
      event.preventDefault();
      closeDialog(load.dialog, loadButton);
    }
  }
  for (const dialog of [save.dialog, load.dialog]) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog, dialog === save.dialog ? saveButton : loadButton);
    });
  }

  row.append(saveButton, loadButton);
  content.append(row, input);
  document.body.append(save.dialog, load.dialog);
  saveButton.addEventListener('click', showSave);
  loadButton.addEventListener('click', () => input.click());
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsLayerFiles = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      row.remove();
      input.remove();
      save.dialog.remove();
      load.dialog.remove();
      delete map._jsmarsLayerFiles;
    }
  };
}

/**
 * Queue the layer file commands until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleLayerFiles() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installLayerFiles(map);
  }, 0);
}
