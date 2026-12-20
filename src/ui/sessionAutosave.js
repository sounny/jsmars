/**
 * Desktop JMARS autosave.
 * Every 5 minutes, and when the page closes, the browser keeps a backup of the
 * body, layer stack, and map view. Restore Autosave puts that backup back.
 * Bookmarks already stay in this browser as they are edited.
 */

import { jmarsState } from '../jmars-state.js';
import { normalizeBodyKey, switchActiveBody } from '../util/body.js';

export const AUTOSAVE_KEY = 'jsmars.autosave';
export const AUTOSAVE_DELAY_MS = 300000;
export const AUTOSAVE_MAX_MS = 10000;
export const AUTOSAVE_FAILURE_LIMIT = 3;
export const AUTOSAVE_STOP_MESSAGE =
  'Autosave (automatic backup) has stopped. Use Save Session to make sure you do not lose any unsaved data.';
export const RESTORE_AUTOSAVE_LABEL = 'Restore Autosave';

/**
 * @param {number} failures
 * @returns {boolean}
 */
export function shouldStopAutosave(failures) {
  return Number(failures) >= AUTOSAVE_FAILURE_LIMIT;
}

/**
 * @param {number} failures
 * @param {boolean} failed
 * @returns {number}
 */
export function nextAutosaveFailures(failures, failed) {
  if (!failed) return 0;
  const current = Number.isFinite(Number(failures)) ? Number(failures) : 0;
  return current + 1;
}

/**
 * @param {string} iso
 * @returns {string}
 */
export function formatAutosaveTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString();
}

/**
 * @param {object} state
 * @param {{getCenter?: Function, getZoom?: Function}|null} map
 * @returns {object}
 */
export function buildAutosaveSnapshot(state, map) {
  const source = state && typeof state === 'object' ? state : {};
  let view = source.view && typeof source.view === 'object' ? { ...source.view } : { lat: 0, lng: 0, zoom: 2 };
  if (map && typeof map.getCenter === 'function' && typeof map.getZoom === 'function') {
    const center = map.getCenter();
    view = {
      lat: Number(center?.lat),
      lng: Number(center?.lng),
      zoom: Number(map.getZoom())
    };
  }
  const layers = Array.isArray(source.activeLayers) ? source.activeLayers : [];
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    body: normalizeBodyKey(source.body),
    view: {
      lat: Number(view.lat),
      lng: Number(view.lng),
      zoom: Number(view.zoom)
    },
    activeLayers: layers.map((layer) => ({
      id: String(layer?.id || ''),
      opacity: Number.isFinite(Number(layer?.opacity)) ? Number(layer.opacity) : 1,
      visible: layer?.visible !== false
    })).filter((layer) => layer.id)
  };
}

/**
 * @param {unknown} raw
 * @returns {object|null}
 */
export function parseAutosave(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }
  if (!data || typeof data !== 'object') return null;
  const lat = Number(data.view?.lat);
  const lng = Number(data.view?.lng);
  const zoom = Number(data.view?.zoom);
  if (![lat, lng, zoom].every(Number.isFinite)) return null;
  if (!Array.isArray(data.activeLayers)) return null;
  return {
    version: 1,
    savedAt: typeof data.savedAt === 'string' ? data.savedAt : '',
    body: normalizeBodyKey(data.body),
    view: { lat, lng, zoom },
    activeLayers: data.activeLayers
      .map((layer) => ({
        id: String(layer?.id || ''),
        opacity: Number.isFinite(Number(layer?.opacity)) ? Number(layer.opacity) : 1,
        visible: layer?.visible !== false
      }))
      .filter((layer) => layer.id)
  };
}

/**
 * @param {Storage} [storage]
 * @returns {object|null}
 */
export function readAutosave(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  return parseAutosave(storage.getItem(AUTOSAVE_KEY));
}

/**
 * @param {object} snapshot
 * @param {Storage} [storage]
 */
export function writeAutosave(snapshot, storage = globalThis.localStorage) {
  if (!storage || typeof storage.setItem !== 'function') {
    throw new Error('Autosave storage is unavailable.');
  }
  const parsed = parseAutosave(snapshot);
  if (!parsed) throw new Error('Autosave snapshot is incomplete.');
  storage.setItem(AUTOSAVE_KEY, JSON.stringify({ ...parsed, savedAt: snapshot.savedAt || parsed.savedAt || new Date().toISOString() }));
}

function findSessionContent() {
  const headers = document.querySelectorAll('.accordion-header');
  for (const header of headers) {
    if ((header.textContent || '').trim() === 'Session') {
      return header.parentElement?.querySelector('.accordion-content') || null;
    }
  }
  return null;
}

/**
 * @param {L.Map} map
 * @param {{delayMs?: number, storage?: Storage, now?: Function}} [options]
 * @returns {{detach: Function, saveNow: Function}|null}
 */
export function installSessionAutosave(map, options = {}) {
  if (!map || map._jsmarsAutosave || typeof document === 'undefined') return null;
  if (document.getElementById('restore-autosave')) return null;
  const host = findSessionContent();
  if (!host) return null;

  const storage = options.storage || globalThis.localStorage;
  const delayMs = Number.isFinite(options.delayMs) ? options.delayMs : AUTOSAVE_DELAY_MS;
  const now = typeof options.now === 'function' ? options.now : () => Date.now();

  const note = document.createElement('p');
  note.id = 'autosave-note';
  note.textContent = 'If JSMARS closed unexpectedly, use Restore Autosave to continue from where you left off.';
  note.style.cssText = 'margin:8px 0 0;font-size:11px;color:#94a3b8;';

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'restore-autosave';
  button.className = 'tool-btn';
  button.textContent = RESTORE_AUTOSAVE_LABEL;
  button.setAttribute('aria-label', RESTORE_AUTOSAVE_LABEL);
  button.style.cssText = 'min-width:44px;min-height:44px;margin-top:6px;';

  const status = document.createElement('div');
  status.id = 'autosave-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'font-size:11px;color:#94a3b8;margin-top:4px;';

  host.appendChild(note);
  host.appendChild(button);
  host.appendChild(status);

  let failures = 0;
  let stopped = false;
  let timer = null;
  let saving = false;

  function refreshRestore() {
    const snapshot = readAutosave(storage);
    button.disabled = !snapshot;
    if (snapshot) {
      const when = formatAutosaveTime(snapshot.savedAt);
      button.title = when ? `Last saved ${when}` : 'Restore the last autosave';
      if (!status.textContent || status.dataset.kind === 'saved') {
        status.dataset.kind = 'saved';
        status.textContent = when ? `Last autosave ${when}` : 'An autosave is available.';
      }
    } else {
      button.title = 'No autosave file found';
      button.disabled = true;
      if (!status.textContent) status.textContent = 'No autosave yet.';
    }
  }

  function stopAutosave() {
    stopped = true;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    status.dataset.kind = 'stopped';
    status.textContent = AUTOSAVE_STOP_MESSAGE;
    status.style.color = '#fca5a5';
  }

  function saveNow() {
    if (stopped || saving) return false;
    saving = true;
    const started = now();
    try {
      const snapshot = buildAutosaveSnapshot(jmarsState.state, map);
      writeAutosave(snapshot, storage);
      const elapsed = now() - started;
      if (elapsed > AUTOSAVE_MAX_MS) {
        failures = nextAutosaveFailures(failures, true);
        if (shouldStopAutosave(failures)) stopAutosave();
        return false;
      }
      failures = nextAutosaveFailures(failures, false);
      refreshRestore();
      return true;
    } catch (err) {
      failures = nextAutosaveFailures(failures, true);
      if (shouldStopAutosave(failures)) stopAutosave();
      return false;
    } finally {
      saving = false;
    }
  }

  async function restore() {
    const snapshot = readAutosave(storage);
    if (!snapshot) {
      status.dataset.kind = 'missing';
      status.textContent = 'No autosave file found';
      return;
    }
    const controller = globalThis.window?.jmars;
    try {
      if (controller) {
        await Promise.resolve(switchActiveBody(controller, snapshot.body));
      } else {
        jmarsState.set('body', snapshot.body);
      }
      jmarsState.setActiveLayers(snapshot.activeLayers);
      if (controller && typeof controller.applyViewState === 'function') {
        controller.applyViewState(snapshot.view);
      } else if (typeof map.setView === 'function') {
        map.setView([snapshot.view.lat, snapshot.view.lng], snapshot.view.zoom);
      }
      status.dataset.kind = 'restored';
      status.style.color = '#86efac';
      status.textContent = 'Autosave restored.';
    } catch (err) {
      status.dataset.kind = 'error';
      status.style.color = '#fca5a5';
      status.textContent = 'Unable to restore autosave.';
    }
  }

  function onPageHide() {
    saveNow();
  }

  button.addEventListener('click', () => {
    restore();
  });
  window.addEventListener('pagehide', onPageHide);
  timer = setInterval(saveNow, delayMs);
  refreshRestore();

  const handle = {
    saveNow,
    restore,
    detach() {
      if (timer) clearInterval(timer);
      window.removeEventListener('pagehide', onPageHide);
      note.remove();
      button.remove();
      status.remove();
      map._jsmarsAutosave = null;
    }
  };
  map._jsmarsAutosave = handle;
  return handle;
}

export function scheduleSessionAutosave() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    const map = globalThis.window?.jmars?.map;
    if (map) installSessionAutosave(map);
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
