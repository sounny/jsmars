/**
 * Desktop File → Select Startup Layers...
 * The dialog title is "Save Layers...". Checked layers are stored for the
 * current body and restored the next time that body is shown.
 */

import { jmarsState } from '../jmars-state.js';
import { JMARS_CONFIG } from '../jmars-config.js';

export const STARTUP_LAYERS_LABEL = 'Select Startup Layers...';
export const STARTUP_LAYERS_TITLE = 'Save Layers...';
export const STARTUP_LAYERS_KEY = 'jsmars.startupLayers';
export const STARTUP_SELECT_ALL = 'SELECT ALL';
export const STARTUP_UNSELECT_ALL = 'UNSELECT ALL';
export const STARTUP_SAVE = 'SAVE';
export const STARTUP_EMPTY = 'Select at least one layer.';

/**
 * @param {string} body
 * @param {string} id
 * @returns {string}
 */
export function startupLayerName(body, id) {
  const key = String(body || 'mars').toLowerCase();
  const layers = JMARS_CONFIG.bodies[key]?.layers || [];
  const found = layers.find((layer) => layer.id === id);
  return found?.name || String(id || '');
}

/**
 * @param {Array<{id:string, opacity?:number, visible?:boolean}>} activeLayers
 * @param {string[]} selectedIds
 * @returns {Array<{id:string, opacity:number, visible:boolean}>}
 */
export function selectedStartupLayers(activeLayers, selectedIds) {
  const wanted = new Set(selectedIds || []);
  return (activeLayers || [])
    .filter((layer) => layer && wanted.has(layer.id))
    .map((layer) => ({
      id: layer.id,
      opacity: Number.isFinite(Number(layer.opacity)) ? Number(layer.opacity) : 1,
      visible: layer.visible !== false
    }));
}

/**
 * @param {object|null} store
 * @param {string} body
 * @returns {Array<{id:string, opacity:number, visible:boolean}>}
 */
export function startupLayersForBody(store, body) {
  const key = String(body || '').toLowerCase();
  const list = store && store[key];
  if (!Array.isArray(list)) return [];
  return list.filter((layer) => layer && layer.id);
}

function readStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STARTUP_LAYERS_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  localStorage.setItem(STARTUP_LAYERS_KEY, JSON.stringify(store));
}

/**
 * @param {string} body
 * @returns {boolean}
 */
export function applyStartupLayers(body) {
  const key = String(body || 'mars').toLowerCase();
  const known = new Set((JMARS_CONFIG.bodies[key]?.layers || []).map((layer) => layer.id));
  const layers = startupLayersForBody(readStore(), key).filter((layer) => known.has(layer.id));
  if (!layers.length) return false;
  jmarsState.setActiveLayers(layers);
  return true;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installStartupLayers(map) {
  if (!map || map._jsmarsStartupLayers || typeof document === 'undefined') return null;
  const list = document.getElementById('layer-list');
  if (!list || !list.parentElement || document.getElementById('startup-layers-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'startup-layers-btn';
  button.textContent = STARTUP_LAYERS_LABEL;
  button.title = STARTUP_LAYERS_LABEL;
  button.setAttribute('aria-label', STARTUP_LAYERS_LABEL);
  button.style.cssText = 'display:flex;align-items:center;justify-content:center;width:calc(100% - 16px);min-width:44px;min-height:44px;margin:8px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const dialog = document.createElement('div');
  dialog.id = 'startup-layers-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'startup-layers-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(420px,100%);max-height:min(520px,86dvh);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'startup-layers-title';
  title.textContent = STARTUP_LAYERS_TITLE;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const choices = document.createElement('div');
  choices.id = 'startup-layers-choices';
  choices.style.cssText = 'display:flex;flex-direction:column;gap:6px;overflow:auto;';

  const status = document.createElement('div');
  status.id = 'startup-layers-status';
  status.setAttribute('role', 'status');
  status.style.cssText = 'min-height:1.2em;color:#fca5a5;font:12px/1.4 system-ui,sans-serif;';

  const selectAll = document.createElement('button');
  selectAll.type = 'button';
  selectAll.id = 'startup-layers-all';
  selectAll.textContent = STARTUP_SELECT_ALL;
  selectAll.style.cssText = 'min-width:44px;min-height:44px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const save = document.createElement('button');
  save.type = 'button';
  save.id = 'startup-layers-save';
  save.textContent = STARTUP_SAVE;
  save.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1d4ed8;color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const close = document.createElement('button');
  close.type = 'button';
  close.id = 'startup-layers-close';
  close.textContent = 'CLOSE';
  close.setAttribute('aria-label', 'Close startup layers');
  close.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;';

  function currentBody() {
    return String(globalThis.window?.jmars?.currentBody || jmarsState.get('body') || 'mars').toLowerCase();
  }

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function fillChoices() {
    choices.replaceChildren();
    status.textContent = '';
    selectAll.textContent = STARTUP_SELECT_ALL;
    const body = currentBody();
    const active = jmarsState.get('activeLayers') || [];
    for (const layer of active) {
      const row = document.createElement('label');
      row.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;font:13px/1.3 system-ui,sans-serif;';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = layer.id;
      box.id = `startup-layer-${layer.id}`;
      box.style.cssText = 'width:20px;height:20px;';
      const name = document.createElement('span');
      name.textContent = startupLayerName(body, layer.id);
      row.append(box, name);
      choices.appendChild(row);
    }
  }

  function openDialog() {
    fillChoices();
    dialog.hidden = false;
    dialog.style.display = 'flex';
    selectAll.focus();
  }

  selectAll.addEventListener('click', () => {
    const boxes = choices.querySelectorAll('input[type="checkbox"]');
    const check = selectAll.textContent === STARTUP_SELECT_ALL;
    boxes.forEach((box) => {
      box.checked = check;
    });
    selectAll.textContent = check ? STARTUP_UNSELECT_ALL : STARTUP_SELECT_ALL;
  });

  save.addEventListener('click', () => {
    const body = currentBody();
    const selectedIds = Array.from(choices.querySelectorAll('input[type="checkbox"]:checked')).map((box) => box.value);
    const layers = selectedStartupLayers(jmarsState.get('activeLayers') || [], selectedIds);
    if (!layers.length) {
      status.textContent = STARTUP_EMPTY;
      return;
    }
    const store = readStore();
    store[body] = layers;
    writeStore(store);
    applyStartupLayers(body);
    closeDialog();
  });

  close.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeDialog();
    }
  }

  function onBodyChanged(event) {
    const body = event?.detail?.body || currentBody();
    applyStartupLayers(body);
  }

  actions.append(selectAll, save, close);
  panel.append(title, choices, status, actions);
  dialog.appendChild(panel);
  list.parentElement.insertBefore(button, list);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('jmars:body-changed', onBodyChanged);
  map._jsmarsStartupLayers = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('jmars:body-changed', onBodyChanged);
      button.remove();
      dialog.remove();
      delete map._jsmarsStartupLayers;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * Applies a saved startup stack after the default layers are in place.
 * No-op on pages that are not the map app.
 */
export function scheduleStartupLayers() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (!map) return;
    installStartupLayers(map);
    const body = globalThis.window?.jmars?.currentBody || 'mars';
    applyStartupLayers(body);
  }, 0);
}
