/**
 * Desktop Options → Autoclose Add Layer.
 * When enabled, adding a layer closes the available-layers list.
 * The choice is remembered for the next startup. Default is off.
 */

export const AUTOCLOSE_LABEL = 'Autoclose Add Layer';
export const AUTOCLOSE_TITLE = 'Automatically close the add layer dialog after a layer has been added. This setting will be remembered on the next JMARS startup.';
export const AUTOCLOSE_KEY = 'jsmars.closeAddLayerOnSelection';

/**
 * @returns {boolean}
 */
export function readAutocloseAddLayer() {
  try {
    return localStorage.getItem(AUTOCLOSE_KEY) === 'yes';
  } catch {
    return false;
  }
}

/**
 * @param {boolean} enabled
 */
export function writeAutocloseAddLayer(enabled) {
  try {
    localStorage.setItem(AUTOCLOSE_KEY, enabled ? 'yes' : 'no');
  } catch {
    /* private browsing */
  }
}

function availableHeader() {
  return [...document.querySelectorAll('.layer-section-header')].find((header) => {
    const title = header.querySelector('span');
    return title && title.textContent === 'Available Layers';
  }) || null;
}

function closeAvailableLayers() {
  const header = availableHeader();
  const icon = header?.querySelector('span:last-child');
  if (icon && icon.textContent === '-') header.click();
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installAutocloseAddLayer(map) {
  if (!map || map._jsmarsAutocloseAddLayer || typeof document === 'undefined') return null;
  const list = document.getElementById('layer-list');
  if (!list || !list.parentElement) return null;

  const row = document.createElement('label');
  row.id = 'autoclose-add-layer-row';
  row.style.cssText = 'display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 10px;cursor:pointer;color:#e2e8f0;font-size:13px;';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.id = 'autoclose-add-layer';
  checkbox.title = AUTOCLOSE_TITLE;
  checkbox.setAttribute('aria-label', AUTOCLOSE_LABEL);
  checkbox.checked = readAutocloseAddLayer();
  checkbox.style.cssText = 'width:18px;height:18px;margin:0;flex:0 0 auto;';

  const text = document.createElement('span');
  text.textContent = AUTOCLOSE_LABEL;
  row.append(checkbox, text);
  list.parentElement.insertBefore(row, list);

  checkbox.addEventListener('change', () => {
    writeAutocloseAddLayer(checkbox.checked);
  });

  function onClick(event) {
    const button = event.target?.closest?.('button');
    if (!button || button.textContent.trim() !== '+ Add') return;
    if (!checkbox.checked) return;
    closeAvailableLayers();
  }

  document.addEventListener('click', onClick, false);
  map._jsmarsAutocloseAddLayer = true;

  return {
    detach() {
      document.removeEventListener('click', onClick, false);
      row.remove();
      delete map._jsmarsAutocloseAddLayer;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleAutocloseAddLayer() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installAutocloseAddLayer(map);
  }, 0);
}
