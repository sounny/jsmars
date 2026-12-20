/**
 * Desktop Tools → Selection.
 * Ctrl+Shift+D (Command+Shift+D on a Mac) returns to the pointer.
 * Pressing it again leaves Selection selected.
 */

import { EVENTS } from '../constants.js';

export const SELECTION_TITLE = 'Selection   Ctrl+\u21E7-D';

const TOGGLE_OFF_IDS = [
  'measure-dist-btn',
  'measure-area-btn',
  'investigate-tool-btn',
  'crater-tool-btn',
  'profile-tool-btn',
  'enhanced-profile-btn',
  'pan-tool-btn',
  'zoom-click-in-btn',
  'zoom-click-out-btn'
];

/**
 * @param {KeyboardEvent|{key?: string, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, repeat?: boolean}} event
 * @returns {boolean}
 */
export function selectionShortcut(event) {
  if (!event || event.altKey || event.repeat) return false;
  if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) return false;
  return event.key === 'd' || event.key === 'D';
}

function isTypingTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function toolIsOn(el) {
  if (!el) return false;
  return el.classList.contains('active') || el.getAttribute('aria-pressed') === 'true';
}

function anotherToolIsActive() {
  if (TOGGLE_OFF_IDS.some((id) => toolIsOn(document.getElementById(id)))) return true;
  const shapes = globalThis.window?.shapeLayer;
  return Boolean(shapes && (shapes.activeDrawType || shapes.drawHandler));
}

function releaseOtherTools() {
  TOGGLE_OFF_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (toolIsOn(el)) el.click();
  });
  const shapes = globalThis.window?.shapeLayer;
  if (shapes && (shapes.activeDrawType || shapes.drawHandler)) shapes.stopDrawing();
}

/**
 * Install after the map and tool buttons exist.
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installSelectionTool(map) {
  if (!map || map._jsmarsSelectionTool || typeof document === 'undefined') return null;
  if (typeof L === 'undefined' || !L.control || typeof map.getContainer !== 'function') return null;

  if (!document.getElementById('jmars-selection-style')) {
    const style = document.createElement('style');
    style.id = 'jmars-selection-style';
    style.textContent = [
      '#selection-tool-btn{display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;border:0;background:#0284c7;color:#fff;font:600 12px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;}',
      '#selection-tool-btn[aria-pressed="false"]{background:#fff;color:#333;}',
      '#selection-tool-btn:focus-visible{outline:2px solid #38bdf8;outline-offset:2px;}'
    ].join('');
    document.head.appendChild(style);
  }

  const control = L.control({ position: 'topright' });
  let button;

  function paint() {
    if (!button) return;
    const selected = !anotherToolIsActive();
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
  }

  function select() {
    releaseOtherTools();
    paint();
  }

  control.onAdd = function onAdd() {
    const wrap = L.DomUtil.create('div', 'leaflet-bar');
    L.DomEvent.disableClickPropagation(wrap);
    L.DomEvent.disableScrollPropagation(wrap);
    button = document.createElement('button');
    button.type = 'button';
    button.id = 'selection-tool-btn';
    button.textContent = 'Selection';
    button.title = SELECTION_TITLE;
    button.setAttribute('aria-label', 'Selection');
    button.addEventListener('click', select);
    wrap.appendChild(button);
    paint();
    return wrap;
  };

  function onKeyDown(event) {
    if (!selectionShortcut(event) || isTypingTarget(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    select();
  }

  function onToolChange() {
    paint();
  }

  control.addTo(map);
  window.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('click', onToolChange, false);
  document.addEventListener(EVENTS.TOOL_ACTIVATED, onToolChange);
  document.addEventListener(EVENTS.TOOL_DEACTIVATED, onToolChange);
  map._jsmarsSelectionTool = true;

  return {
    detach() {
      window.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('click', onToolChange, false);
      document.removeEventListener(EVENTS.TOOL_ACTIVATED, onToolChange);
      document.removeEventListener(EVENTS.TOOL_DEACTIVATED, onToolChange);
      map.removeControl(control);
      delete map._jsmarsSelectionTool;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleSelectionTool() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installSelectionTool(map);
  }, 0);
}
