/**
 * Desktop View → Undo Entire Surface Resize.
 * Viewing the whole surface remembers the center and zoom. Undo puts them back
 * once, then the command waits for the next entire-surface view.
 */

export const RESIZE_ENTIRE_SURFACE_LABEL = 'Resize to View Entire Surface';
export const UNDO_ENTIRE_SURFACE_LABEL = 'Undo Entire Surface Resize';

/**
 * Equirectangular bounds for the whole body.
 * @returns {[[number, number], [number, number]]}
 */
export function surfaceBounds() {
  return [[-90, -180], [90, 180]];
}

/**
 * @param {{lat: number, lng: number, zoom: number}|null} record
 * @returns {boolean}
 */
export function canUndoSurface(record) {
  return Boolean(
    record
    && Number.isFinite(record.lat)
    && Number.isFinite(record.lng)
    && Number.isFinite(record.zoom)
  );
}

/**
 * @param {L.Map} map
 * @returns {{lat: number, lng: number, zoom: number}|null}
 */
export function captureSurfaceView(map) {
  if (!map || typeof map.getCenter !== 'function' || typeof map.getZoom !== 'function') return null;
  const center = map.getCenter();
  const record = { lat: center.lat, lng: center.lng, zoom: map.getZoom() };
  return canUndoSurface(record) ? record : null;
}

/**
 * @param {L.Map} map
 * @returns {void}
 */
export function showEntireSurface(map) {
  if (!map || typeof map.fitBounds !== 'function') return;
  map.fitBounds(surfaceBounds(), { animate: false });
}

/**
 * @param {L.Map} map
 * @param {{lat: number, lng: number, zoom: number}} record
 * @returns {boolean}
 */
export function restoreSurfaceView(map, record) {
  if (!map || typeof map.setView !== 'function' || !canUndoSurface(record)) return false;
  map.setView([record.lat, record.lng], record.zoom, { animate: false });
  return true;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installUndoSurfaceResize(map) {
  if (!map || map._jsmarsUndoSurface || typeof document === 'undefined') return null;
  if (document.getElementById('undo-entire-surface')) return null;
  const host = document.querySelector('.map-options-container');
  if (!host) return null;

  let record = null;

  const undo = document.createElement('button');
  undo.type = 'button';
  undo.id = 'undo-entire-surface';
  undo.className = 'tool-btn';
  undo.textContent = UNDO_ENTIRE_SURFACE_LABEL;
  undo.title = 'Restore the center and zoom from before the last entire-surface view';
  undo.setAttribute('aria-label', UNDO_ENTIRE_SURFACE_LABEL);
  undo.style.cssText = 'min-width:44px;min-height:44px;margin:8px;';

  function setEnabled(enabled) {
    undo.disabled = !enabled;
    undo.setAttribute('aria-disabled', enabled ? 'false' : 'true');
  }

  function remember() {
    record = captureSurfaceView(map);
    setEnabled(canUndoSurface(record));
  }

  function fit() {
    remember();
    showEntireSurface(map);
  }

  function undoFit() {
    if (!restoreSurfaceView(map, record)) return;
    record = null;
    setEnabled(false);
  }

  const existing = document.getElementById('entire-surface-btn');
  if (existing && existing.dataset.undoHook !== '1') {
    existing.dataset.undoHook = '1';
    existing.addEventListener('click', remember, true);
  } else if (!existing && !document.getElementById('resize-entire-surface')) {
    const fitButton = document.createElement('button');
    fitButton.type = 'button';
    fitButton.id = 'resize-entire-surface';
    fitButton.className = 'tool-btn';
    fitButton.textContent = RESIZE_ENTIRE_SURFACE_LABEL;
    fitButton.title = 'Fit the whole surface and remember this center and zoom';
    fitButton.setAttribute('aria-label', RESIZE_ENTIRE_SURFACE_LABEL);
    fitButton.style.cssText = 'min-width:44px;min-height:44px;margin:8px;';
    fitButton.addEventListener('click', fit);
    host.insertBefore(fitButton, host.firstChild);
  }

  undo.addEventListener('click', undoFit);
  setEnabled(false);
  host.insertBefore(undo, host.firstChild);
  map._jsmarsUndoSurface = true;

  return {
    detach() {
      undo.remove();
      document.getElementById('resize-entire-surface')?.remove();
      delete map._jsmarsUndoSurface;
    }
  };
}

/**
 * Queue the command until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleUndoSurfaceResize() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    const map = globalThis.window?.jmars?.map;
    if (map) installUndoSurfaceResize(map);
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
