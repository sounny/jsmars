/**
 * Desktop main-view "M" and panner "P" marks.
 * Options → Hide M & P Icons remembers the choice for the next startup.
 */

export const HIDE_MP_LABEL = 'Hide M & P Icons';
export const HIDE_MP_TITLE = 'Toggle the M and P icons that show up in the bottom left corner of the main and panner windows.';
export const HIDE_MP_KEY = 'jsmars.hideMPIcons';

/**
 * @returns {boolean} True when the marks should be hidden.
 */
export function readHideMPIcons() {
  try {
    return localStorage.getItem(HIDE_MP_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * @param {boolean} hidden
 */
export function writeHideMPIcons(hidden) {
  try {
    localStorage.setItem(HIDE_MP_KEY, hidden ? 'true' : 'false');
  } catch {
    /* private browsing */
  }
}

function badge(id, letter, label) {
  const el = document.createElement('span');
  el.id = id;
  el.className = 'jmars-pane-icon';
  el.textContent = letter;
  el.title = label;
  el.setAttribute('aria-label', label);
  return el;
}

function ensureStyle() {
  if (document.getElementById('jmars-pane-icon-style')) return;
  const style = document.createElement('style');
  style.id = 'jmars-pane-icon-style';
  style.textContent = [
    '.jmars-pane-icon{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;border:1px solid #c5c9d6;background:rgba(12,16,24,0.72);color:#f8fafc;font:700 12px/1 system-ui,sans-serif;pointer-events:none;box-sizing:border-box;}',
    '.jmars-pane-icon[hidden]{display:none !important;}',
    '#main-m-icon{margin:0 0 4px 2px;}',
    '#panner-p-icon{position:absolute;top:6px;left:6px;z-index:1000;}'
  ].join('');
  document.head.appendChild(style);
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installMapPaneIcons(map) {
  if (!map || map._jsmarsMapPaneIcons || typeof document === 'undefined') return null;
  const container = map.getContainer?.();
  if (!container) return null;

  ensureStyle();

  const corner = container.querySelector('.leaflet-bottom.leaflet-left') || container;
  const mainIcon = badge('main-m-icon', 'M', 'Main view');
  corner.prepend(mainIcon);

  let pannerIcon = null;
  let checkbox = null;
  let hidden = readHideMPIcons();

  function apply() {
    mainIcon.hidden = hidden;
    if (pannerIcon) pannerIcon.hidden = hidden;
    if (checkbox) checkbox.checked = hidden;
  }

  function ensurePannerIcon() {
    const panner = document.getElementById('jmars-panner');
    if (!panner) return;
    if (!pannerIcon) pannerIcon = document.getElementById('panner-p-icon');
    if (!pannerIcon) {
      pannerIcon = badge('panner-p-icon', 'P', 'Panner view');
      panner.appendChild(pannerIcon);
    }
    pannerIcon.hidden = hidden;
  }

  const host = document.getElementById('fixed-overlays');
  let row = null;
  if (host && !document.getElementById('hide-mp-icons')) {
    row = document.createElement('label');
    row.id = 'hide-mp-icons-row';
    row.style.cssText = 'display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 2px;cursor:pointer;color:#e2e8f0;font-size:13px;';
    checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = 'hide-mp-icons';
    checkbox.title = HIDE_MP_TITLE;
    checkbox.setAttribute('aria-label', HIDE_MP_LABEL);
    checkbox.style.cssText = 'width:18px;height:18px;margin:0;flex:0 0 auto;';
    const text = document.createElement('span');
    text.textContent = HIDE_MP_LABEL;
    row.append(checkbox, text);
    host.appendChild(row);
    checkbox.addEventListener('change', () => {
      hidden = checkbox.checked;
      writeHideMPIcons(hidden);
      apply();
    });
  }

  ensurePannerIcon();
  apply();

  const observer = new MutationObserver(() => ensurePannerIcon());
  observer.observe(document.body, { childList: true, subtree: true });

  map._jsmarsMapPaneIcons = true;
  return {
    detach() {
      observer.disconnect();
      mainIcon.remove();
      pannerIcon?.remove();
      row?.remove();
      delete map._jsmarsMapPaneIcons;
    }
  };
}
