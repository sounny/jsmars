/**
 * Desktop Body → Reload Saved Layers.
 * The first layer stack seen for a body is kept as that body's saved file.
 * Later edits stay local until Reload Saved Layers restores the saved stack.
 */

import { jmarsState } from '../jmars-state.js';

export const RELOAD_LAYERS_LABEL = 'Reload Saved Layers';
export const RELOAD_LAYERS_TITLE = 'Reload the saved layer stack for this body.';
export const RELOAD_LAYERS_STATUS = 'Reloaded saved layers';
export const RELOAD_LAYERS_EMPTY = 'No saved layers for this body.';
export const SAVED_LAYERS_KEY = 'jsmars.savedLayers';

/**
 * @param {string} body
 * @returns {string}
 */
export function savedBodyKey(body) {
  return typeof body === 'string' ? body.trim().toLowerCase() : '';
}

/**
 * @param {Array<{id?: string, opacity?: number, visible?: boolean}>} layers
 * @returns {Array<{id: string, opacity: number, visible: boolean}>}
 */
export function layerSnapshot(layers) {
  if (!Array.isArray(layers)) return [];
  return layers.map((layer) => {
    if (!layer || typeof layer.id !== 'string' || !layer.id.trim()) return null;
    const opacity = typeof layer.opacity === 'number' && Number.isFinite(layer.opacity)
      ? Math.max(0, Math.min(1, layer.opacity))
      : 1;
    return { id: layer.id, opacity, visible: layer.visible !== false };
  }).filter(Boolean);
}

/**
 * @param {Storage} [storage]
 * @returns {Object<string, Array<{id: string, opacity: number, visible: boolean}>>}
 */
export function readSavedLayerStore(storage = localStorage) {
  try {
    const raw = storage.getItem(SAVED_LAYERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

/**
 * @param {string} body
 * @param {Storage} [storage]
 * @returns {Array<{id: string, opacity: number, visible: boolean}>|null}
 */
export function savedLayersFor(body, storage = localStorage) {
  const key = savedBodyKey(body);
  if (!key) return null;
  const snap = layerSnapshot(readSavedLayerStore(storage)[key]);
  return snap.length ? snap : null;
}

/**
 * Store the stack the first time a body is seen. Later calls keep the original.
 * @param {string} body
 * @param {Array} layers
 * @param {Storage} [storage]
 * @returns {Array<{id: string, opacity: number, visible: boolean}>|null}
 */
export function rememberLayers(body, layers, storage = localStorage) {
  const key = savedBodyKey(body);
  const snap = layerSnapshot(layers);
  if (!key || !snap.length) return null;
  const store = readSavedLayerStore(storage);
  const existing = layerSnapshot(store[key]);
  if (existing.length) return existing;
  store[key] = snap;
  try {
    storage.setItem(SAVED_LAYERS_KEY, JSON.stringify(store));
  } catch {
    return null;
  }
  return snap;
}

function currentBody() {
  return globalThis.window?.jmars?.currentBody || jmarsState.get('body') || 'mars';
}

function rememberCurrent() {
  rememberLayers(currentBody(), jmarsState.get('activeLayers'));
}

function rememberWhenReady(tries = 20) {
  if (layerSnapshot(jmarsState.get('activeLayers')).length) {
    rememberCurrent();
    return;
  }
  if (tries > 0) setTimeout(() => rememberWhenReady(tries - 1), 50);
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installReloadSavedLayers(map) {
  if (!map || map._jsmarsReloadSavedLayers || typeof document === 'undefined') return null;
  const list = document.getElementById('layer-list');
  if (!list || !list.parentElement || document.getElementById('reload-saved-layers-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'reload-saved-layers-btn';
  button.textContent = RELOAD_LAYERS_LABEL;
  button.title = RELOAD_LAYERS_TITLE;
  button.setAttribute('aria-label', RELOAD_LAYERS_LABEL);
  button.style.cssText = 'display:flex;align-items:center;justify-content:center;width:calc(100% - 20px);min-height:44px;margin:8px 10px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const status = document.createElement('div');
  status.id = 'reload-saved-layers-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'margin:0 10px 8px;min-height:1.2em;color:#94a3b8;font:12px/1.4 system-ui,sans-serif;';

  button.addEventListener('click', () => {
    const saved = savedLayersFor(currentBody());
    if (!saved) {
      status.textContent = RELOAD_LAYERS_EMPTY;
      return;
    }
    jmarsState.setActiveLayers(saved.map((layer) => ({ ...layer })));
    status.textContent = RELOAD_LAYERS_STATUS;
  });

  list.parentElement.insertBefore(button, list);
  list.parentElement.insertBefore(status, list);
  map._jsmarsReloadSavedLayers = true;
  document.addEventListener('jmars:body-changed', onBodyChanged);

  return {
    detach() {
      button.remove();
      status.remove();
      document.removeEventListener('jmars:body-changed', onBodyChanged);
      delete map._jsmarsReloadSavedLayers;
    }
  };
}

function onBodyChanged() {
  rememberWhenReady();
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleReloadSavedLayers() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (!map) return;
    rememberWhenReady();
    installReloadSavedLayers(map);
  }, 0);
}
