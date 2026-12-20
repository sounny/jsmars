/**
 * Desktop Tools → Measure.
 * Ctrl+Shift+M (Command+Shift+M on a Mac) selects the distance tool.
 * Pressing it again leaves the tool selected.
 */

export const MEASURE_TITLE = 'Measure   Ctrl+\u21E7-M';

/**
 * @param {KeyboardEvent|{key?: string, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, repeat?: boolean}} event
 * @returns {boolean}
 */
export function measureShortcut(event) {
  if (!event || event.altKey || event.repeat) return false;
  if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) return false;
  return event.key === 'm' || event.key === 'M';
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
export function installMeasureShortcut(map) {
  if (!map || map._jsmarsMeasureShortcut) return null;
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;

  const button = document.getElementById('measure-dist-btn');
  if (button && !button.title) button.title = MEASURE_TITLE;

  function onKeyDown(event) {
    if (!measureShortcut(event) || isTypingTarget(event.target)) return;
    const target = document.getElementById('measure-dist-btn');
    if (!target || target.classList.contains('active')) return;
    event.preventDefault();
    event.stopPropagation();
    target.click();
  }

  window.addEventListener('keydown', onKeyDown, true);
  map._jsmarsMeasureShortcut = true;

  return {
    detach() {
      window.removeEventListener('keydown', onKeyDown, true);
      delete map._jsmarsMeasureShortcut;
    }
  };
}
