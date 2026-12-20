/**
 * Desktop View → Show Layer Manager.
 * Opens the sidebar, expands the Layer Manager section, and moves focus
 * there. Ctrl+H is the desktop accelerator.
 */

export const SHOW_LAYER_MANAGER_LABEL = 'Show Layer Manager';

/**
 * @param {KeyboardEvent|{key?: string, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, repeat?: boolean}} event
 * @returns {boolean}
 */
export function showLayerManagerShortcut(event) {
  if (!event || event.altKey || event.shiftKey || event.metaKey || event.repeat) return false;
  if (!event.ctrlKey) return false;
  return event.key === 'h' || event.key === 'H';
}

function isTypingTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * Open the layer manager the way the desktop View menu does.
 * @param {Document} [root]
 * @returns {boolean}
 */
export function revealLayerManager(root = document) {
  if (!root) return false;
  const toggle = root.getElementById('sidebar-toggle');
  if (toggle && toggle.getAttribute('aria-expanded') === 'false') {
    toggle.click();
  }

  const controls = root.getElementById('controls');
  const handle = controls?.querySelector('.mobile-sheet-handle-wrap');
  if (handle && controls.classList.contains('is-mobile-sheet') && handle.getAttribute('aria-expanded') !== 'true') {
    handle.click();
  }

  const sections = [...(controls?.querySelectorAll('.accordion-section') || [])];
  let header = null;
  sections.forEach((section) => {
    const sectionHeader = section.querySelector('.accordion-header');
    const selected = sectionHeader?.textContent?.trim() === 'Layer Manager';
    section.classList.toggle('expanded', selected);
    if (sectionHeader) sectionHeader.setAttribute('aria-expanded', selected ? 'true' : 'false');
    if (selected) header = sectionHeader;
  });

  if (!header) return false;
  if (typeof header.focus === 'function') header.focus();
  if (typeof header.scrollIntoView === 'function') header.scrollIntoView({ block: 'nearest' });
  return true;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installShowLayerManager(map) {
  if (!map || map._jsmarsShowLayerManager) return null;
  if (typeof L === 'undefined' || typeof L.control !== 'function') return null;

  const control = L.control({ position: 'topright' });
  control.onAdd = () => {
    const bar = L.DomUtil.create('div', 'leaflet-bar');
    const button = L.DomUtil.create('button', '', bar);
    button.id = 'show-layer-manager-btn';
    button.type = 'button';
    button.textContent = SHOW_LAYER_MANAGER_LABEL;
    button.title = SHOW_LAYER_MANAGER_LABEL;
    button.setAttribute('aria-label', SHOW_LAYER_MANAGER_LABEL);
    button.style.cssText = 'min-height:44px;padding:0 8px;font:12px/1.2 sans-serif;background:#0f172a;color:#f8fafc;border:0;cursor:pointer;white-space:nowrap;';
    L.DomEvent.disableClickPropagation(bar);
    L.DomEvent.disableScrollPropagation(bar);
    L.DomEvent.on(button, 'click', (event) => {
      L.DomEvent.stop(event);
      revealLayerManager(document);
    });
    return bar;
  };

  function onKeyDown(event) {
    if (!showLayerManagerShortcut(event) || isTypingTarget(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    revealLayerManager(document);
  }

  map.addControl(control);
  window.addEventListener('keydown', onKeyDown, true);
  map._jsmarsShowLayerManager = true;

  return {
    detach() {
      window.removeEventListener('keydown', onKeyDown, true);
      map.removeControl(control);
      delete map._jsmarsShowLayerManager;
    }
  };
}
