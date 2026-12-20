/**
 * Desktop crater menu: Center on crater, and Remove last crater.
 * The list follows crater-added, crater-remove, and crater-clear events.
 */

export const CENTER_CRATER_LABEL = 'Center on crater';
export const REMOVE_LAST_CRATER_LABEL = 'Remove last crater';
export const CENTER_CRATER_EMPTY = 'No crater to center';
export const REMOVE_LAST_CRATER_EMPTY = 'No crater to remove';
export const CENTER_CRATER_DONE = 'Centered on crater';
export const REMOVE_LAST_CRATER_DONE = 'Removed last crater';

/**
 * @param {Array<{id:string, lat:number, lng:number}>} craters
 * @returns {{id:string, lat:number, lng:number}|null}
 */
export function lastCrater(craters) {
  if (!Array.isArray(craters) || craters.length === 0) return null;
  const crater = craters[craters.length - 1];
  if (!crater || crater.id == null) return null;
  return crater;
}

/**
 * @param {Array<{id:string}>} craters
 * @param {string} id
 * @returns {Array}
 */
export function withoutCrater(craters, id) {
  if (!Array.isArray(craters)) return [];
  return craters.filter((crater) => crater && crater.id !== id);
}

function buttonStyle() {
  return 'display:flex;align-items:center;justify-content:center;flex:1;min-width:44px;min-height:44px;padding:0 10px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer;';
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installCraterFocus(map) {
  if (!map || map._jsmarsCraterFocus || typeof document === 'undefined') return null;
  const table = document.getElementById('crater-table-container');
  if (!table || !table.parentElement || document.getElementById('center-crater-btn')) return null;

  let craters = [];

  const row = document.createElement('div');
  row.id = 'crater-focus-actions';
  row.style.cssText = 'display:flex;gap:8px;margin:0 0 8px;';

  const centerBtn = document.createElement('button');
  centerBtn.type = 'button';
  centerBtn.id = 'center-crater-btn';
  centerBtn.textContent = CENTER_CRATER_LABEL;
  centerBtn.title = CENTER_CRATER_LABEL;
  centerBtn.setAttribute('aria-label', CENTER_CRATER_LABEL);
  centerBtn.style.cssText = buttonStyle();

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.id = 'remove-last-crater-btn';
  removeBtn.textContent = REMOVE_LAST_CRATER_LABEL;
  removeBtn.title = REMOVE_LAST_CRATER_LABEL;
  removeBtn.setAttribute('aria-label', REMOVE_LAST_CRATER_LABEL);
  removeBtn.style.cssText = buttonStyle();

  const status = document.createElement('div');
  status.id = 'crater-focus-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'min-height:1.2em;margin:0 0 8px;color:#94a3b8;font:12px/1.4 system-ui,sans-serif;';

  function paint() {
    const empty = !lastCrater(craters);
    centerBtn.disabled = empty;
    removeBtn.disabled = empty;
  }

  function onAdded(event) {
    const detail = event.detail || {};
    if (detail.id == null || !Number.isFinite(Number(detail.lat)) || !Number.isFinite(Number(detail.lng))) return;
    craters = withoutCrater(craters, detail.id).concat([{
      id: detail.id,
      lat: Number(detail.lat),
      lng: Number(detail.lng)
    }]);
    paint();
  }

  function onRemove(event) {
    const id = event.detail && event.detail.id;
    craters = withoutCrater(craters, id);
    paint();
  }

  function onClear() {
    craters = [];
    paint();
  }

  centerBtn.addEventListener('click', () => {
    const crater = lastCrater(craters);
    if (!crater) {
      status.textContent = CENTER_CRATER_EMPTY;
      return;
    }
    const lat = Math.max(-90, Math.min(90, crater.lat));
    map.setView([lat, crater.lng], map.getZoom(), { animate: false });
    status.textContent = CENTER_CRATER_DONE;
  });

  removeBtn.addEventListener('click', () => {
    const crater = lastCrater(craters);
    if (!crater) {
      status.textContent = REMOVE_LAST_CRATER_EMPTY;
      return;
    }
    document.dispatchEvent(new CustomEvent('jmars:crater-remove-request', { detail: { id: crater.id } }));
    status.textContent = REMOVE_LAST_CRATER_DONE;
  });

  row.appendChild(centerBtn);
  row.appendChild(removeBtn);
  table.parentElement.insertBefore(row, table);
  table.parentElement.insertBefore(status, table);
  document.addEventListener('jmars:crater-added', onAdded);
  document.addEventListener('jmars:crater-remove-request', onRemove);
  document.addEventListener('jmars:crater-clear-request', onClear);
  paint();
  map._jsmarsCraterFocus = true;

  return {
    detach() {
      document.removeEventListener('jmars:crater-added', onAdded);
      document.removeEventListener('jmars:crater-remove-request', onRemove);
      document.removeEventListener('jmars:crater-clear-request', onClear);
      row.remove();
      status.remove();
      delete map._jsmarsCraterFocus;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleCraterFocus() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installCraterFocus(map);
  }, 0);
}
