/**
 * Desktop Lat/Lon Grid can draw on the 3D view.
 * Visible on 3D starts on. Switching to the globe turns the globe grid on
 * when the Lat/Lon Grid is shown.
 */

export const GRID_GLOBE_STORAGE_KEY = 'jsmars.gridGlobeVisible';

/**
 * @param {Storage|null|undefined} storage
 * @returns {boolean}
 */
export function readGridGlobeVisible(storage) {
  if (!storage) return true;
  try {
    const raw = storage.getItem(GRID_GLOBE_STORAGE_KEY);
    if (raw == null) return true;
    return raw !== '0';
  } catch (err) {
    return true;
  }
}

/**
 * @param {Storage|null|undefined} storage
 * @param {boolean} visible
 * @returns {boolean}
 */
export function writeGridGlobeVisible(storage, visible) {
  const next = Boolean(visible);
  if (storage) {
    try {
      storage.setItem(GRID_GLOBE_STORAGE_KEY, next ? '1' : '0');
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return next;
}

/**
 * @param {{gridActive?: boolean, visibleOn3d?: boolean, view3d?: boolean}} state
 * @returns {boolean}
 */
export function globeGridDesired(state) {
  return Boolean(state && state.gridActive && state.visibleOn3d && state.view3d);
}

function gridIsActive() {
  const button = document.getElementById('grid-toggle-btn');
  if (!button) return false;
  return button.classList.contains('active') || /Hide Lat\/Lon Grid/.test(button.textContent || '');
}

function ensureCheckbox() {
  const settings = document.getElementById('grid-settings');
  if (!settings || settings.querySelector('#grid-globe-visible')) return;
  const label = document.createElement('label');
  label.className = 'grid-globe-toggle';
  label.style.display = 'flex';
  label.style.alignItems = 'center';
  label.style.gap = '8px';
  label.style.minHeight = '44px';
  label.style.color = '#94a3b8';
  label.style.fontSize = '13px';
  label.style.cursor = 'pointer';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = 'grid-globe-visible';
  input.checked = readGridGlobeVisible(window.localStorage);
  input.style.width = '18px';
  input.style.height = '18px';
  const text = document.createElement('span');
  text.textContent = 'Visible on 3D';
  label.appendChild(input);
  label.appendChild(text);
  settings.appendChild(label);
  input.addEventListener('change', () => {
    writeGridGlobeVisible(window.localStorage, input.checked);
    syncGlobeGrid();
  });
}

let enabledByUs = false;
let syncing = false;

function syncGlobeGrid() {
  if (syncing) return;
  ensureCheckbox();
  const checkbox = document.getElementById('grid-globe-visible');
  const desired = globeGridDesired({
    gridActive: gridIsActive(),
    visibleOn3d: checkbox ? checkbox.checked : readGridGlobeVisible(window.localStorage),
    view3d: document.body.classList.contains('view-3d')
  });
  const button = document.getElementById('globe-grid-btn');
  if (!button) return;
  const pressed = button.getAttribute('aria-pressed') === 'true';
  if (desired && !pressed) {
    syncing = true;
    button.click();
    enabledByUs = true;
    syncing = false;
  } else if (!desired && enabledByUs && pressed) {
    syncing = true;
    button.click();
    enabledByUs = false;
    syncing = false;
  } else if (!desired) {
    enabledByUs = false;
  }
}

let installed = false;

/**
 * @returns {boolean}
 */
export function installGridGlobe() {
  if (installed) return true;
  if (!document.getElementById('grid-toggle-btn') || !document.getElementById('view-mode-3d')) return false;
  installed = true;
  ensureCheckbox();
  const later = () => window.setTimeout(syncGlobeGrid, 0);
  document.getElementById('grid-toggle-btn').addEventListener('click', later);
  document.getElementById('view-mode-3d').addEventListener('click', () => window.setTimeout(syncGlobeGrid, 400));
  document.getElementById('view-mode-2d')?.addEventListener('click', later);
  const observer = new MutationObserver(() => syncGlobeGrid());
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  observer.observe(document.body, { childList: true, subtree: true });
  syncGlobeGrid();
  return true;
}

export function scheduleGridGlobe() {
  let tries = 0;
  const tick = () => {
    if (installGridGlobe()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
