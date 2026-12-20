/**
 * Desktop Tools → Draw Profile.
 * Ctrl+Shift+Z (Command+Shift+Z on a Mac) selects the linear profile tool.
 * Pressing it again leaves the tool selected.
 */

export const PROFILE_TITLE = 'Draw Profile   Ctrl+\u21E7-Z';

/**
 * @param {KeyboardEvent|{key?: string, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, repeat?: boolean}} event
 * @returns {boolean}
 */
export function profileShortcut(event) {
  if (!event || event.altKey || event.repeat) return false;
  if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) return false;
  return event.key === 'z' || event.key === 'Z';
}

function isTypingTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installProfileShortcut(map) {
  if (!map || map._jsmarsProfileShortcut) return null;
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;

  const button = document.getElementById('enhanced-profile-btn');
  if (button && !button.title) button.title = PROFILE_TITLE;

  function onKeyDown(event) {
    if (!profileShortcut(event) || isTypingTarget(event.target)) return;
    const target = document.getElementById('enhanced-profile-btn');
    if (!target || target.classList.contains('active')) return;
    event.preventDefault();
    event.stopPropagation();
    target.click();
  }

  window.addEventListener('keydown', onKeyDown, true);
  map._jsmarsProfileShortcut = true;

  return {
    detach() {
      window.removeEventListener('keydown', onKeyDown, true);
      delete map._jsmarsProfileShortcut;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleProfileShortcut() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installProfileShortcut(map);
  }, 0);
}
