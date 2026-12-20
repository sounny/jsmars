/**
 * Desktop selected-shape outline from ShapeLayerStyles.
 * The selected line is yellow and its width is 3.
 */

import { EVENTS } from '../../constants.js';

export const SHAPE_SELECTED_COLOR = '#ffff00';
export const SHAPE_SELECTED_WIDTH = 3;

let installed = false;
let current = null;

function restore(shape) {
  if (!shape?.layer || typeof shape.layer.setStyle !== 'function') return;
  const style = shape.style || {};
  const next = {};
  if (style.color) next.color = style.color;
  if (style.weight != null) next.weight = style.weight;
  if (Object.keys(next).length) shape.layer.setStyle(next);
}

/**
 * Paint the selected shape yellow at width 3 and restore the previous one.
 * @param {object|null} shape
 */
export function applyShapeSelection(shape) {
  if (current && current !== shape) restore(current);
  if (shape?.layer && typeof shape.layer.setStyle === 'function') {
    shape.layer.setStyle({
      color: SHAPE_SELECTED_COLOR,
      weight: SHAPE_SELECTED_WIDTH
    });
    current = shape;
    return true;
  }
  current = null;
  return false;
}

export function installShapeSelection() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener(EVENTS.SHAPE_SELECTED, (event) => {
    applyShapeSelection(event.detail || null);
  });
  document.addEventListener(EVENTS.SHAPE_DELETED, (event) => {
    if (current && event.detail && current.id === event.detail.id) current = null;
  });
}
