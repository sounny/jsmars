/**
 * Desktop Options → Confirm on exit.
 * Off by default. When on, leaving the page asks the browser to confirm.
 * The choice is stored in localStorage.
 */

export const CONFIRM_EXIT_LABEL = 'Confirm on exit';
export const CONFIRM_EXIT_TITLE = 'Ask for a confirmation on exit of JMARS.';
export const CONFIRM_EXIT_MESSAGE = 'Exit JSMARS ?';
export const CONFIRM_EXIT_KEY = 'jsmars.confirmExit';

/**
 * Desktop rule: leave immediately when the option is off, or when the
 * user answers yes.
 * @param {boolean} enabled
 * @param {boolean} confirmed
 * @returns {boolean}
 */
export function leaveIsConfirmed(enabled, confirmed) {
  if (!enabled) return true;
  return confirmed === true;
}

/**
 * @param {Storage|null|undefined} storage
 * @returns {boolean}
 */
export function readConfirmExit(storage) {
  try {
    return storage?.getItem(CONFIRM_EXIT_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {boolean} enabled
 */
export function writeConfirmExit(storage, enabled) {
  try {
    storage?.setItem(CONFIRM_EXIT_KEY, enabled ? 'true' : 'false');
  } catch {
    /* private mode and disabled storage keep the in-memory choice */
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installConfirmExit(map) {
  if (!map || map._jsmarsConfirmExit) return null;
  if (typeof L === 'undefined' || typeof L.control !== 'function') return null;
  if (typeof document === 'undefined') return null;

  const storage = typeof localStorage !== 'undefined' ? localStorage : null;
  let enabled = readConfirmExit(storage);
  let input = null;

  const control = L.control({ position: 'topright' });
  control.onAdd = () => {
    const bar = L.DomUtil.create('div', 'leaflet-bar');
    const label = L.DomUtil.create('label', '', bar);
    label.id = 'confirm-exit-label';
    label.title = CONFIRM_EXIT_TITLE;
    label.style.cssText = 'display:flex;align-items:center;gap:6px;min-height:44px;padding:0 8px;font:12px/1.2 sans-serif;background:#0f172a;color:#f8fafc;cursor:pointer;white-space:nowrap;';
    input = L.DomUtil.create('input', '', label);
    input.id = 'confirm-exit';
    input.type = 'checkbox';
    input.checked = enabled;
    input.setAttribute('aria-label', CONFIRM_EXIT_LABEL);
    input.style.cssText = 'width:18px;height:18px;margin:0;';
    const text = L.DomUtil.create('span', '', label);
    text.textContent = CONFIRM_EXIT_LABEL;
    L.DomEvent.disableClickPropagation(bar);
    L.DomEvent.disableScrollPropagation(bar);
    L.DomEvent.on(input, 'change', () => {
      enabled = input.checked;
      writeConfirmExit(storage, enabled);
    });
    return bar;
  };

  function onBeforeUnload(event) {
    if (!enabled) return;
    event.preventDefault();
    event.returnValue = CONFIRM_EXIT_MESSAGE;
  }

  map.addControl(control);
  window.addEventListener('beforeunload', onBeforeUnload);
  map._jsmarsConfirmExit = true;

  return {
    detach() {
      window.removeEventListener('beforeunload', onBeforeUnload);
      map.removeControl(control);
      delete map._jsmarsConfirmExit;
    }
  };
}
