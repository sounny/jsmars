/**
 * Desktop Tools → Resize View.
 * Drag a box and the main map fits that extent. Undo restores the
 * previous center and zoom, matching Undo Entire Surface Resize.
 */

export const RESIZE_LABEL = 'Resize Main View';
export const UNDO_RESIZE_LABEL = 'Undo Entire Surface Resize';
export const RESIZE_DRAG_MIN_PX = 8;

/**
 * A drag must cover both width and height before it resizes the view.
 * @param {number} dx
 * @param {number} dy
 * @param {number} [minimum]
 * @returns {boolean}
 */
export function dragIsLargeEnough(dx, dy, minimum = RESIZE_DRAG_MIN_PX) {
  return Math.abs(dx) >= minimum && Math.abs(dy) >= minimum;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installResizeMainView(map) {
  if (!map || map._jsmarsResizeMainView || typeof document === 'undefined') return null;
  if (typeof L === 'undefined' || !L.control || typeof map.getContainer !== 'function') return null;

  if (!document.getElementById('jmars-resize-view-style')) {
    const style = document.createElement('style');
    style.id = 'jmars-resize-view-style';
    style.textContent = [
      '#resize-view-btn,#undo-resize-btn{display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;border:0;background:#fff;color:#333;font:600 12px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;}',
      '#resize-view-btn[aria-pressed="true"]{background:#0284c7;color:#fff;}',
      '#resize-view-btn:focus-visible,#undo-resize-btn:focus-visible{outline:2px solid #38bdf8;outline-offset:2px;}',
      '#undo-resize-btn[hidden]{display:none !important;}',
      '#resize-view-box{position:absolute;border:2px solid #d6336c;background:rgba(214,51,108,0.15);z-index:650;pointer-events:none;display:none;}'
    ].join('');
    document.head.appendChild(style);
  }

  const container = map.getContainer();
  const box = document.createElement('div');
  box.id = 'resize-view-box';
  container.appendChild(box);

  let armed = false;
  let previous = null;
  let drag = null;
  let button;
  let undoButton;

  function paint() {
    if (!button) return;
    button.setAttribute('aria-pressed', armed ? 'true' : 'false');
    container.style.cursor = armed ? 'crosshair' : '';
    if (armed) map.dragging.disable();
    else map.dragging.enable();
  }

  function setArmed(next) {
    armed = next;
    drag = null;
    box.style.display = 'none';
    paint();
  }

  function showUndo(show) {
    if (undoButton) undoButton.hidden = !show;
  }

  function placeBox(x1, y1, x2, y2) {
    const left = Math.min(x1, x2);
    const top = Math.min(y1, y2);
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    box.style.width = `${Math.abs(x2 - x1)}px`;
    box.style.height = `${Math.abs(y2 - y1)}px`;
    box.style.display = 'block';
  }

  function localPoint(event) {
    const rect = container.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onPointerDown(event) {
    if (!armed || event.button !== 0) return;
    const target = event.target;
    if (target && typeof target.closest === 'function' && target.closest('.leaflet-control, button, a, input, textarea, select')) return;
    drag = localPoint(event);
    placeBox(drag.x, drag.y, drag.x, drag.y);
    container.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (!drag) return;
    const point = localPoint(event);
    placeBox(drag.x, drag.y, point.x, point.y);
  }

  function onPointerUp(event) {
    if (!drag) return;
    const start = drag;
    const end = localPoint(event);
    drag = null;
    box.style.display = 'none';
    setArmed(false);
    if (!dragIsLargeEnough(end.x - start.x, end.y - start.y)) return;
    const bounds = L.latLngBounds(
      map.containerPointToLatLng(L.point(start.x, start.y)),
      map.containerPointToLatLng(L.point(end.x, end.y))
    );
    const center = map.getCenter();
    previous = { lat: center.lat, lng: center.lng, zoom: map.getZoom() };
    map.fitBounds(bounds, { animate: false });
    showUndo(true);
  }

  function undo() {
    if (!previous) return;
    map.setView([previous.lat, previous.lng], previous.zoom, { animate: false });
    previous = null;
    showUndo(false);
  }

  const control = L.control({ position: 'topright' });
  control.onAdd = function onAdd() {
    const wrap = L.DomUtil.create('div', 'leaflet-bar');
    L.DomEvent.disableClickPropagation(wrap);
    L.DomEvent.disableScrollPropagation(wrap);

    button = document.createElement('button');
    button.type = 'button';
    button.id = 'resize-view-btn';
    button.textContent = 'Resize';
    button.title = RESIZE_LABEL;
    button.setAttribute('aria-label', RESIZE_LABEL);
    button.addEventListener('click', () => setArmed(!armed));

    undoButton = document.createElement('button');
    undoButton.type = 'button';
    undoButton.id = 'undo-resize-btn';
    undoButton.textContent = 'Undo';
    undoButton.title = UNDO_RESIZE_LABEL;
    undoButton.setAttribute('aria-label', UNDO_RESIZE_LABEL);
    undoButton.hidden = true;
    undoButton.addEventListener('click', undo);

    wrap.append(button, undoButton);
    paint();
    return wrap;
  };

  function onKeyDown(event) {
    if (!armed || event.key !== 'Escape') return;
    setArmed(false);
  }

  control.addTo(map);
  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown, true);
  map._jsmarsResizeMainView = true;

  return {
    detach() {
      setArmed(false);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown, true);
      box.remove();
      map.removeControl(control);
      delete map._jsmarsResizeMainView;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleResizeMainView() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installResizeMainView(map);
  }, 0);
}
