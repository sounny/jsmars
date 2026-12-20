/**
 * Desktop Pan tool.
 * The toolbar button selects the hand cursor. A middle-mouse drag pans
 * the map by the pointer movement and then restores the previous tool,
 * matching the desktop middle-button pan.
 */

export const PAN_TITLE = 'Pan   Ctrl+\u21E7-P';

/**
 * @param {KeyboardEvent|{key?: string, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, repeat?: boolean}} event
 * @returns {boolean}
 */
export function panShortcut(event) {
  if (!event || event.altKey || event.repeat) return false;
  if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) return false;
  return event.key === 'p' || event.key === 'P';
}

/**
 * Pixel delta of a middle-mouse drag, in map panBy coordinates.
 * The geographic content follows the pointer.
 * @param {number} dx
 * @param {number} dy
 * @returns {[number, number]}
 */
export function middlePanBy(dx, dy) {
  const x = Number(dx);
  const y = Number(dy);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return [0, 0];
  return [-x, -y];
}

function isTypingTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function isControlTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(target.closest('.leaflet-control, button, a, input, textarea, select'));
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installPanTool(map) {
  if (!map || typeof map.getContainer !== 'function' || map._jsmarsPanTool) return null;
  if (typeof L === 'undefined' || typeof L.control !== 'function') return null;

  const control = L.control({ position: 'topright' });
  let button = null;
  let active = false;
  let temporary = false;
  let dragging = false;
  let last = null;

  control.onAdd = () => {
    const bar = L.DomUtil.create('div', 'leaflet-bar');
    button = L.DomUtil.create('button', '', bar);
    button.id = 'pan-tool-btn';
    button.type = 'button';
    button.textContent = 'Pan';
    button.title = PAN_TITLE;
    button.setAttribute('aria-label', 'Pan');
    button.setAttribute('aria-pressed', 'false');
    button.style.cssText = 'min-width:44px;min-height:44px;padding:0 8px;font:12px/1 sans-serif;background:#0f172a;color:#f8fafc;border:0;cursor:pointer;';
    L.DomEvent.disableClickPropagation(bar);
    L.DomEvent.disableScrollPropagation(bar);
    L.DomEvent.on(button, 'click', (event) => {
      L.DomEvent.stop(event);
      setActive(!active);
    });
    return bar;
  };

  function paint() {
    if (!button) return;
    const pressed = active || temporary;
    button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    button.style.background = pressed ? '#0284c7' : '#0f172a';
    const container = map.getContainer();
    if (dragging) container.style.cursor = 'grabbing';
    else if (pressed) container.style.cursor = 'grab';
    else container.style.cursor = '';
  }

  function setActive(next) {
    active = Boolean(next);
    paint();
  }

  function onKeyDown(event) {
    if (!panShortcut(event) || isTypingTarget(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    setActive(!active);
  }

  function onMouseDown(event) {
    if (event.button !== 1 || dragging || isControlTarget(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    dragging = true;
    temporary = !active;
    last = { x: event.clientX, y: event.clientY };
    paint();
  }

  function onMouseMove(event) {
    if (!dragging || !last) return;
    event.preventDefault();
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    last = { x: event.clientX, y: event.clientY };
    if (dx !== 0 || dy !== 0) map.panBy(middlePanBy(dx, dy), { animate: false });
  }

  function onMouseUp(event) {
    if (!dragging || event.button !== 1) return;
    dragging = false;
    temporary = false;
    last = null;
    paint();
  }

  map.addControl(control);
  const container = map.getContainer();
  window.addEventListener('keydown', onKeyDown, true);
  container.addEventListener('mousedown', onMouseDown, true);
  window.addEventListener('mousemove', onMouseMove, true);
  window.addEventListener('mouseup', onMouseUp, true);
  map._jsmarsPanTool = true;

  return {
    detach() {
      window.removeEventListener('keydown', onKeyDown, true);
      container.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('mousemove', onMouseMove, true);
      window.removeEventListener('mouseup', onMouseUp, true);
      map.removeControl(control);
      container.style.cursor = '';
      delete map._jsmarsPanTool;
    }
  };
}
