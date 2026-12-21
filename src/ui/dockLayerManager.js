/**
 * Desktop View → Dock Layer Manager.
 * Dragging the Layer Manager header floats it, the same way the desktop
 * app tears that panel out of the main window. Dock puts it back.
 */

export const DOCK_LAYER_MANAGER_LABEL = 'Dock Layer Manager';
export const DOCK_LAYER_MANAGER_STORAGE_KEY = 'jsmars.layerManagerDocked';
export const DOCK_DRAG_THRESHOLD_PX = 12;

/**
 * A drag undocks once the pointer has moved far enough to be intentional.
 * @param {{x: number, y: number}} start
 * @param {{x: number, y: number}} end
 * @param {number} [threshold]
 * @returns {boolean}
 */
export function shouldUndock(start, end, threshold = DOCK_DRAG_THRESHOLD_PX) {
  if (!start || !end) return false;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return Math.hypot(dx, dy) >= threshold;
}

/**
 * Keep a floating panel inside the viewport.
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {number} viewportW
 * @param {number} viewportH
 * @param {number} [margin]
 * @returns {{x: number, y: number}}
 */
export function clampFramePosition(x, y, width, height, viewportW, viewportH, margin = 8) {
  const maxX = Math.max(margin, viewportW - width - margin);
  const maxY = Math.max(margin, viewportH - height - margin);
  return {
    x: Math.min(maxX, Math.max(margin, x)),
    y: Math.min(maxY, Math.max(margin, y))
  };
}

function readDocked() {
  try {
    return globalThis.localStorage?.getItem(DOCK_LAYER_MANAGER_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

function writeDocked(docked) {
  try {
    globalThis.localStorage?.setItem(DOCK_LAYER_MANAGER_STORAGE_KEY, docked ? '1' : '0');
  } catch {
    /* private mode or a blocked store */
  }
}

function findLayerSection() {
  for (const header of document.querySelectorAll('.accordion-header')) {
    if (header.textContent.trim() === 'Layer Manager') return header.closest('.accordion-section');
  }
  return null;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installDockLayerManager(map) {
  if (!map || map._jsmarsDockLayerManager || typeof document === 'undefined') return null;
  const section = findLayerSection();
  const header = section?.querySelector('.accordion-header');
  const content = section?.querySelector('.accordion-content');
  if (!section || !header || !content || document.getElementById('dock-layer-manager')) return null;

  const homeParent = section.parentElement;
  const homeNext = section.nextElementSibling;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'dock-layer-manager';
  button.className = 'tool-btn';
  button.textContent = DOCK_LAYER_MANAGER_LABEL;
  button.title = 'Return the Layer Manager to the sidebar';
  button.setAttribute('aria-label', DOCK_LAYER_MANAGER_LABEL);
  button.style.cssText = 'min-width:44px;min-height:44px;margin:8px;';

  let frame = null;
  let drag = null;

  function placeFrame(x, y) {
    const width = frame.offsetWidth || 320;
    const height = frame.offsetHeight || 240;
    const pos = clampFramePosition(x, y, width, height, window.innerWidth, window.innerHeight);
    frame.style.left = `${pos.x}px`;
    frame.style.top = `${pos.y}px`;
  }

  function setDockedAttribute(docked) {
    button.dataset.docked = docked ? '1' : '0';
    button.setAttribute('aria-pressed', docked ? 'true' : 'false');
  }

  function dock() {
    if (homeNext && homeNext.parentElement === homeParent) homeParent.insertBefore(section, homeNext);
    else homeParent.appendChild(section);
    frame?.remove();
    frame = null;
    section.classList.add('expanded');
    header.setAttribute('aria-expanded', 'true');
    setDockedAttribute(true);
    writeDocked(true);
    if (window.innerWidth <= 768 && typeof window.mobileSheet?.expand === 'function') window.mobileSheet.expand();
    section.scrollIntoView({ block: 'nearest' });
  }

  function undock(x, y) {
    if (!frame) {
      frame = document.createElement('div');
      frame.id = 'layer-manager-frame';
      frame.setAttribute('role', 'dialog');
      frame.setAttribute('aria-label', 'Layer Manager');
      frame.style.cssText = 'position:fixed;z-index:4000;width:min(360px,calc(100vw - 16px));max-height:min(70vh,640px);display:flex;flex-direction:column;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.45);overflow:auto;';
      document.body.appendChild(frame);
    }
    frame.appendChild(section);
    section.classList.add('expanded');
    header.setAttribute('aria-expanded', 'true');
    placeFrame(x, y);
    setDockedAttribute(false);
    writeDocked(false);
  }

  function onPointerDown(event) {
    if (event.button != null && event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && shouldUndock(drag, { x: event.clientX, y: event.clientY })) {
      drag.moved = true;
      header.dataset.dragged = '1';
      undock(event.clientX, event.clientY);
    } else if (drag.moved && frame) {
      placeFrame(event.clientX - 40, event.clientY - 16);
    }
  }

  function onPointerUp(event) {
    if (!drag || event.pointerId !== drag.id) return;
    drag = null;
  }

  function onClickCapture(event) {
    if (header.dataset.dragged === '1') {
      event.stopImmediatePropagation();
      event.preventDefault();
      delete header.dataset.dragged;
    }
  }

  content.insertBefore(button, content.firstChild);
  button.addEventListener('click', dock);
  header.addEventListener('click', onClickCapture, true);
  header.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);
  document.addEventListener('pointercancel', onPointerUp);
  setDockedAttribute(true);
  if (!readDocked()) undock(72, 72);
  map._jsmarsDockLayerManager = true;

  return {
    detach() {
      dock();
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      header.removeEventListener('pointerdown', onPointerDown);
      header.removeEventListener('click', onClickCapture, true);
      button.remove();
      delete map._jsmarsDockLayerManager;
    }
  };
}

/**
 * Queue the command until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleDockLayerManager() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installDockLayerManager(map);
  }, 0);
}
