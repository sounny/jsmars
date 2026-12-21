/**
 * Desktop Body → Reset Layers.
 * Confirms, then replaces the active stack with the current body's default layer.
 */

import { JMARS_CONFIG } from '../jmars-config.js';
import { jmarsState } from '../jmars-state.js';

export const RESET_LAYERS_LABEL = 'Reset Layers';
export const RESET_LAYERS_MESSAGE = 'Are you sure you want to reset the layers?';

/**
 * @param {string} [bodyKey]
 * @returns {string|null}
 */
export function defaultLayerId(bodyKey) {
  const bodies = JMARS_CONFIG.bodies || {};
  const key = typeof bodyKey === 'string' ? bodyKey.trim().toLowerCase() : '';
  const body = bodies[key] || bodies.mars;
  return body?.defaultLayer || bodies.mars?.defaultLayer || null;
}

/**
 * Replace the active stack with the body's default layer.
 * @param {string} [bodyKey]
 * @returns {Array<{id: string, opacity: number, visible: boolean}>|null}
 */
export function resetLayerStack(bodyKey) {
  const id = defaultLayerId(bodyKey);
  if (!id) return null;
  const next = [{ id, opacity: 1, visible: true }];
  jmarsState.setActiveLayers(next);
  return next;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installResetLayers(map) {
  if (!map || map._jsmarsResetLayers || typeof document === 'undefined') return null;
  const list = document.getElementById('layer-list');
  if (!list || !list.parentElement || document.getElementById('reset-layers-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'reset-layers-btn';
  button.textContent = RESET_LAYERS_LABEL;
  button.title = RESET_LAYERS_MESSAGE;
  button.setAttribute('aria-label', RESET_LAYERS_LABEL);
  button.style.cssText = 'display:flex;align-items:center;justify-content:center;width:calc(100% - 20px);min-height:44px;margin:8px 10px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  button.addEventListener('click', () => {
    if (!window.confirm(RESET_LAYERS_MESSAGE)) return;
    const body = globalThis.window?.jmars?.currentBody || jmarsState.get('body');
    resetLayerStack(body);
  });

  list.parentElement.insertBefore(button, list);
  map._jsmarsResetLayers = true;

  return {
    detach() {
      button.remove();
      delete map._jsmarsResetLayers;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleResetLayers() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installResetLayers(map);
  }, 0);
}
