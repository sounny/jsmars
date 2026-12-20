/**
 * Desktop Tools → Draw Shape.
 * Ctrl+Shift+X (Command+Shift+X on a Mac) starts a polygon when no
 * shape is being drawn. Pressing it again leaves the current shape draw selected.
 */

export const SHAPE_TITLE = 'Draw Shape   Ctrl+\u21E7-X';

/**
 * @param {KeyboardEvent|{key?: string, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, repeat?: boolean}} event
 * @returns {boolean}
 */
export function shapeShortcut(event) {
  if (!event || event.altKey || event.repeat) return false;
  if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) return false;
  return event.key === 'x' || event.key === 'X';
}

function isTypingTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function shapeDrawIsActive() {
  const shapes = globalThis.window?.shapeLayer;
  return Boolean(shapes && (shapes.activeDrawType || shapes.drawHandler));
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installShapeShortcut(map) {
  if (!map || map._jsmarsShapeShortcut) return null;
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;

  const button = document.getElementById('shape-draw-polygon');
  if (button) button.title = SHAPE_TITLE;

  function onKeyDown(event) {
    if (!shapeShortcut(event) || isTypingTarget(event.target)) return;
    const target = document.getElementById('shape-draw-polygon');
    if (!target || shapeDrawIsActive()) return;
    event.preventDefault();
    event.stopPropagation();
    target.click();
  }

  window.addEventListener('keydown', onKeyDown, true);
  map._jsmarsShapeShortcut = true;

  return {
    detach() {
      window.removeEventListener('keydown', onKeyDown, true);
      delete map._jsmarsShapeShortcut;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleShapeShortcut() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installShapeShortcut(map);
  }, 0);
}
